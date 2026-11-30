from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal
import math

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.attendance.models import Attendance, AttendanceStatus
from apps.guards.models import Guard
from apps.scheduling.models import DutySchedule, ScheduleStatus

EARTH_RADIUS_METERS = 6_371_000.0


@dataclass(frozen=True)
class GeofenceResult:
    is_within_geofence: bool
    distance_meters: float
    allowed_radius_meters: float


def get_grace_period_minutes() -> int:
    value = int(getattr(settings, 'ATTENDANCE_GRACE_PERIOD_MINUTES', 15))
    if value < 0:
        raise ValidationError({'detail': 'ATTENDANCE_GRACE_PERIOD_MINUTES must be non-negative.'})
    return value


def get_early_checkin_minutes() -> int:
    value = int(getattr(settings, 'ATTENDANCE_EARLY_CHECKIN_MINUTES', 30))
    if value < 0:
        raise ValidationError({'detail': 'ATTENDANCE_EARLY_CHECKIN_MINUTES must be non-negative.'})
    return value


def validate_coordinates(latitude, longitude) -> tuple[Decimal, Decimal]:
    """Validate WGS84 latitude/longitude bounds and return normalized Decimals."""
    if latitude is None or longitude is None:
        raise ValidationError({'coordinates': 'Both latitude and longitude are required.'})

    try:
        lat_dec = Decimal(str(latitude))
        lon_dec = Decimal(str(longitude))
    except Exception as exc:
        raise ValidationError({'coordinates': 'Latitude and longitude must be valid decimal numbers.'}) from exc

    if not lat_dec.is_finite() or not lon_dec.is_finite():
        raise ValidationError({'coordinates': 'Latitude and longitude must be finite numbers.'})
    if lat_dec < Decimal('-90') or lat_dec > Decimal('90'):
        raise ValidationError({'latitude': 'Latitude must be between -90 and 90.'})
    if lon_dec < Decimal('-180') or lon_dec > Decimal('180'):
        raise ValidationError({'longitude': 'Longitude must be between -180 and 180.'})

    return lat_dec.quantize(Decimal('0.0000001')), lon_dec.quantize(Decimal('0.0000001'))


def calculate_haversine_distance_meters(
    lat1: float,
    lon1: float,
    lat2: float,
    lon2: float,
) -> float:
    """Compute great-circle distance in meters between two WGS84 points using the Haversine formula."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return EARTH_RADIUS_METERS * c


def verify_site_geofence(site, latitude: Decimal, longitude: Decimal) -> GeofenceResult:
    """Compare submitted GPS coordinates against the site's stored coordinates and geofence radius."""
    distance = calculate_haversine_distance_meters(
        float(latitude),
        float(longitude),
        float(site.latitude),
        float(site.longitude),
    )
    allowed_radius = float(site.geofence_radius)
    return GeofenceResult(
        is_within_geofence=distance <= allowed_radius,
        distance_meters=round(distance, 2),
        allowed_radius_meters=round(allowed_radius, 2),
    )


def _schedule_window(schedule: DutySchedule) -> tuple[datetime, datetime]:
    tz = timezone.get_current_timezone()
    start_dt = timezone.make_aware(datetime.combine(schedule.duty_date, schedule.start_time), tz)
    end_dt = timezone.make_aware(datetime.combine(schedule.duty_date, schedule.end_time), tz)
    return start_dt, end_dt


def _get_active_guard(user) -> Guard:
    guard = Guard.objects.select_related('user').filter(user=user).first()
    if guard is None:
        raise PermissionDenied('Guard profile not found for this account.')
    if not guard.is_active or not guard.user.is_active:
        raise PermissionDenied('Inactive guard accounts cannot record attendance.')
    return guard


@transaction.atomic
def perform_check_in(*, user, schedule_id: int, latitude, longitude) -> tuple[Attendance, GeofenceResult]:
    """
    Validate guard, duty schedule, timing window, duplicate prevention, and site geofence,
    then create an authoritative Attendance record using the server clock.
    """
    guard = _get_active_guard(user)
    lat_dec, lon_dec = validate_coordinates(latitude, longitude)

    schedule = (
        DutySchedule.objects.select_for_update(of=('self',))
        .select_related('guard', 'client', 'site')
        .filter(pk=schedule_id)
        .first()
    )
    if schedule is None:
        raise ValidationError({'schedule_id': 'Invalid duty schedule reference.'})

    if schedule.guard_id != guard.id:
        raise PermissionDenied('You can only check in for your own assigned duty schedule.')

    if schedule.status == ScheduleStatus.CANCELLED:
        raise ValidationError({'schedule_id': 'Cannot check in to a cancelled duty schedule.'})
    if schedule.status == ScheduleStatus.COMPLETED:
        raise ValidationError({'schedule_id': 'Cannot check in to an already completed duty schedule.'})

    if not schedule.site.is_active:
        raise ValidationError({'schedule_id': 'Cannot check in to an inactive site.'})
    if not schedule.client.is_active:
        raise ValidationError({'schedule_id': 'Cannot check in for an inactive client.'})

    if Attendance.objects.filter(schedule=schedule).exists():
        raise ValidationError({'schedule_id': 'An attendance record already exists for this duty schedule.'})

    if Attendance.objects.filter(
        guard=guard,
        check_out_time__isnull=True,
        status__in=[AttendanceStatus.PRESENT, AttendanceStatus.LATE],
    ).exists():
        raise ValidationError({'non_field_errors': 'You already have an active attendance session that has not been checked out.'})

    now = timezone.now()
    local_today = timezone.localtime(now).date()
    start_dt, end_dt = _schedule_window(schedule)
    early_window = timedelta(minutes=get_early_checkin_minutes())
    grace_window = timedelta(minutes=get_grace_period_minutes())

    if schedule.duty_date != local_today:
        raise ValidationError({'schedule_id': f'Duty schedule is for {schedule.duty_date}, not today ({local_today}).'})
    if now < start_dt - early_window:
        raise ValidationError({'schedule_id': 'Too early to check in for this duty schedule.'})
    if now > end_dt:
        raise ValidationError({'schedule_id': 'The scheduled duty window has already ended.'})

    geofence = verify_site_geofence(schedule.site, lat_dec, lon_dec)
    if not geofence.is_within_geofence:
        raise ValidationError(
            {
                'geofence': (
                    f'Outside site geofence. Distance is {geofence.distance_meters}m, '
                    f'allowed radius is {geofence.allowed_radius_meters}m.'
                )
            }
        )

    calculated_status = AttendanceStatus.PRESENT if now <= start_dt + grace_window else AttendanceStatus.LATE

    try:
        attendance = Attendance.objects.create(
            guard=guard,
            schedule=schedule,
            check_in_time=now,
            check_in_latitude=lat_dec,
            check_in_longitude=lon_dec,
            status=calculated_status,
        )
    except IntegrityError as exc:
        raise ValidationError({'schedule_id': 'Duplicate attendance record is not allowed.'}) from exc

    return attendance, geofence


@transaction.atomic
def perform_check_out(
    *,
    user,
    latitude,
    longitude,
    schedule_id: int | None = None,
    attendance_id: int | None = None,
) -> tuple[Attendance, GeofenceResult]:
    """
    Validate guard ownership of an active attendance record and site geofence,
    then complete check-out with server timestamp and calculated working duration.
    """
    guard = _get_active_guard(user)
    lat_dec, lon_dec = validate_coordinates(latitude, longitude)

    qs = Attendance.objects.select_for_update(of=('self',)).select_related('schedule', 'schedule__site', 'guard')

    if attendance_id is not None:
        attendance = qs.filter(pk=attendance_id).first()
        if attendance is None:
            raise ValidationError({'attendance_id': 'Attendance record not found.'})
        if attendance.guard_id != guard.id:
            raise PermissionDenied('You can only check out your own attendance record.')
    elif schedule_id is not None:
        attendance = qs.filter(schedule_id=schedule_id).first()
        if attendance is None:
            raise ValidationError({'schedule_id': 'No active attendance record found for this schedule.'})
        if attendance.guard_id != guard.id:
            raise PermissionDenied('You can only check out your own attendance record.')
    else:
        attendance = qs.filter(
            guard=guard,
            check_out_time__isnull=True,
            status__in=[AttendanceStatus.PRESENT, AttendanceStatus.LATE],
        ).order_by('-check_in_time').first()
        if attendance is None:
            raise ValidationError({'non_field_errors': 'No active check-in found to check out from.'})

    if attendance.status == AttendanceStatus.ABSENT:
        raise ValidationError({'non_field_errors': 'Cannot check out an ABSENT attendance record.'})
    if attendance.check_out_time is not None:
        raise ValidationError({'non_field_errors': 'Attendance has already been checked out.'})

    geofence = verify_site_geofence(attendance.schedule.site, lat_dec, lon_dec)
    if not geofence.is_within_geofence:
        raise ValidationError(
            {
                'geofence': (
                    f'Outside site geofence. Distance is {geofence.distance_meters}m, '
                    f'allowed radius is {geofence.allowed_radius_meters}m.'
                )
            }
        )

    now = timezone.now()
    if now <= attendance.check_in_time:
        now = attendance.check_in_time + timedelta(seconds=1)

    attendance.check_out_time = now
    attendance.check_out_latitude = lat_dec
    attendance.check_out_longitude = lon_dec
    attendance.working_duration = now - attendance.check_in_time
    attendance.save(
        update_fields=[
            'check_out_time',
            'check_out_latitude',
            'check_out_longitude',
            'working_duration',
        ]
    )
    return attendance, geofence


@transaction.atomic
def mark_absent_duties(*, as_of: datetime | None = None, dry_run: bool = False) -> list[int]:
    """
    Mark missed non-cancelled DutySchedules as ABSENT once start_time + grace_period has elapsed
    and no Attendance record exists.
    """
    now = as_of or timezone.now()
    if timezone.is_naive(now):
        now = timezone.make_aware(now, timezone.get_current_timezone())

    grace_delta = timedelta(minutes=get_grace_period_minutes())
    local_today = timezone.localtime(now).date()

    candidate_schedules = (
        DutySchedule.objects.select_for_update(skip_locked=True, of=('self',))
        .select_related('guard')
        .filter(
            status=ScheduleStatus.SCHEDULED,
            duty_date__lte=local_today,
            attendance__isnull=True,
        )
        .order_by('duty_date', 'start_time')
    )

    marked_schedule_ids: list[int] = []
    for schedule in candidate_schedules:
        start_dt, _end_dt = _schedule_window(schedule)
        if now > start_dt + grace_delta:
            marked_schedule_ids.append(schedule.id)
            if not dry_run:
                Attendance.objects.create(
                    guard=schedule.guard,
                    schedule=schedule,
                    status=AttendanceStatus.ABSENT,
                )

    return marked_schedule_ids
