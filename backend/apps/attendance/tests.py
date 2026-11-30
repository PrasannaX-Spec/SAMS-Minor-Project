from datetime import datetime, time, timedelta
from decimal import Decimal
from io import StringIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.attendance.models import Attendance, AttendanceStatus
from apps.attendance.services import calculate_haversine_distance_meters
from apps.clients.models import Client
from apps.guards.models import Guard
from apps.scheduling.models import DutySchedule, ScheduleStatus
from apps.sites.models import Site

User = get_user_model()


class AttendanceAndGPSTests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username='admin_att',
            email='admin_att@example.com',
            password='StrongPassword123!',
            role=UserRole.ADMIN,
        )
        self.client_user = User.objects.create_user(
            username='client_att',
            email='client_att@example.com',
            password='StrongPassword123!',
            role=UserRole.CLIENT,
        )
        self.guard_user1 = User.objects.create_user(
            username='guard_att1',
            email='guard_att1@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard_user2 = User.objects.create_user(
            username='guard_att2',
            email='guard_att2@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )

        self.client_profile = Client.objects.create(user=self.client_user, company_name='Apex Corp')
        self.guard1 = Guard.objects.create(
            user=self.guard_user1,
            full_name='Guard One',
            phone_number='9000000001',
        )
        self.guard2 = Guard.objects.create(
            user=self.guard_user2,
            full_name='Guard Two',
            phone_number='9000000002',
        )

        # Site A with 100m geofence radius
        self.site_a = Site.objects.create(
            client=self.client_profile,
            site_name='Site Alpha',
            address='123 Main St',
            latitude=Decimal('12.9716000'),
            longitude=Decimal('77.5946000'),
            geofence_radius=Decimal('100.00'),
        )
        # Site B with larger 500m geofence radius to verify per-site geofence config
        self.site_b = Site.objects.create(
            client=self.client_profile,
            site_name='Site Beta',
            address='456 Side St',
            latitude=Decimal('12.9716000'),
            longitude=Decimal('77.5946000'),
            geofence_radius=Decimal('500.00'),
        )

        self.today = timezone.localdate()
        self.schedule1 = DutySchedule.objects.create(
            guard=self.guard1,
            client=self.client_profile,
            site=self.site_a,
            duty_date=self.today,
            start_time=time(9, 0),
            end_time=time(17, 0),
            status=ScheduleStatus.SCHEDULED,
        )

    def _local_dt(self, hour: int, minute: int) -> datetime:
        return timezone.make_aware(
            datetime.combine(self.today, time(hour, minute)),
            timezone.get_current_timezone(),
        )

    def test_haversine_distance_sanity(self):
        dist_same = calculate_haversine_distance_meters(12.9716, 77.5946, 12.9716, 77.5946)
        self.assertAlmostEqual(dist_same, 0.0, places=3)
        # ~0.002 degrees lat is ~222m
        dist_far = calculate_haversine_distance_meters(12.9716, 77.5946, 12.9736, 77.5946)
        self.assertGreater(dist_far, 200.0)
        self.assertLess(dist_far, 250.0)

    def test_check_in_present_and_check_out_duration(self):
        self.client.force_authenticate(user=self.guard_user1)
        checkin_dt = self._local_dt(9, 10)  # Within 15-min default grace period -> PRESENT
        checkout_dt = self._local_dt(17, 0)

        with patch('apps.attendance.services.timezone.now', return_value=checkin_dt):
            res_in = self.client.post(
                '/api/v1/attendance/check-in/',
                {
                    'schedule_id': self.schedule1.id,
                    'latitude': '12.9716100',
                    'longitude': '77.5946100',
                    'check_in_time': '2020-01-01T00:00:00Z',  # must be ignored
                },
            )
        self.assertEqual(res_in.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res_in.data['data']['status'], AttendanceStatus.PRESENT)
        self.assertTrue(res_in.data['data']['geofence_verification']['verified'])

        attendance = Attendance.objects.get(schedule=self.schedule1)
        self.assertEqual(attendance.check_in_time, checkin_dt)

        # Duplicate check-in rejected
        with patch('apps.attendance.services.timezone.now', return_value=checkin_dt):
            dup_in = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716100', 'longitude': '77.5946100'},
            )
        self.assertEqual(dup_in.status_code, status.HTTP_400_BAD_REQUEST)

        # Schedule cannot be cancelled once attendance exists
        self.client.force_authenticate(user=self.admin_user)
        cancel_res = self.client.post(f'/api/v1/schedules/{self.schedule1.id}/cancel/')
        self.assertEqual(cancel_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Guard checks out
        self.client.force_authenticate(user=self.guard_user1)
        with patch('apps.attendance.services.timezone.now', return_value=checkout_dt):
            res_out = self.client.post(
                '/api/v1/attendance/check-out/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716200', 'longitude': '77.5946200'},
            )
        self.assertEqual(res_out.status_code, status.HTTP_200_OK)
        self.assertEqual(res_out.data['data']['working_duration_minutes'], 470.0)

        # Duplicate check-out rejected
        with patch('apps.attendance.services.timezone.now', return_value=checkout_dt):
            dup_out = self.client.post(
                '/api/v1/attendance/check-out/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716200', 'longitude': '77.5946200'},
            )
        self.assertEqual(dup_out.status_code, status.HTTP_400_BAD_REQUEST)

    @override_settings(ATTENDANCE_GRACE_PERIOD_MINUTES=10)
    def test_late_status_respects_configurable_grace_period(self):
        self.client.force_authenticate(user=self.guard_user1)
        late_dt = self._local_dt(9, 12)  # 12 min late > 10 min configured grace -> LATE
        with patch('apps.attendance.services.timezone.now', return_value=late_dt):
            res = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716000', 'longitude': '77.5946000'},
            )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['data']['status'], AttendanceStatus.LATE)

    def test_per_site_geofence_enforcement(self):
        self.client.force_authenticate(user=self.guard_user1)
        checkin_dt = self._local_dt(9, 5)
        # ~222m away -> rejected for Site Alpha (100m), allowed for Site Beta (500m)
        with patch('apps.attendance.services.timezone.now', return_value=checkin_dt):
            res_fail = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9736000', 'longitude': '77.5946000'},
            )
        self.assertEqual(res_fail.status_code, status.HTTP_400_BAD_REQUEST)

        sched_b = DutySchedule.objects.create(
            guard=self.guard2,
            client=self.client_profile,
            site=self.site_b,
            duty_date=self.today,
            start_time=time(9, 0),
            end_time=time(17, 0),
        )
        self.client.force_authenticate(user=self.guard_user2)
        with patch('apps.attendance.services.timezone.now', return_value=checkin_dt):
            res_pass = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': sched_b.id, 'latitude': '12.9736000', 'longitude': '77.5946000'},
            )
        self.assertEqual(res_pass.status_code, status.HTTP_201_CREATED)

    def test_cancelled_duty_and_wrong_guard_rejected(self):
        self.client.force_authenticate(user=self.guard_user2)
        with patch('apps.attendance.services.timezone.now', return_value=self._local_dt(9, 5)):
            wrong_guard = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716000', 'longitude': '77.5946000'},
            )
        self.assertEqual(wrong_guard.status_code, status.HTTP_403_FORBIDDEN)

        self.schedule1.status = ScheduleStatus.CANCELLED
        self.schedule1.save(update_fields=['status'])
        self.client.force_authenticate(user=self.guard_user1)
        with patch('apps.attendance.services.timezone.now', return_value=self._local_dt(9, 5)):
            cancelled = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716000', 'longitude': '77.5946000'},
            )
        self.assertEqual(cancelled.status_code, status.HTTP_400_BAD_REQUEST)

    def test_immutability_and_role_access_rules(self):
        with patch('apps.attendance.services.timezone.now', return_value=self._local_dt(9, 0)):
            self.client.force_authenticate(user=self.guard_user1)
            self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716000', 'longitude': '77.5946000'},
            )
        att = Attendance.objects.get(schedule=self.schedule1)

        # Client has no attendance access
        self.client.force_authenticate(user=self.client_user)
        self.assertEqual(self.client.get('/api/v1/attendance/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(f'/api/v1/attendance/{att.id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get('/api/v1/attendance/my-attendance/').status_code, status.HTTP_403_FORBIDDEN)

        # Admin can view all, cannot create/edit/delete
        self.client.force_authenticate(user=self.admin_user)
        self.assertEqual(self.client.get('/api/v1/attendance/').data['data']['count'], 1)
        self.assertEqual(self.client.post('/api/v1/attendance/', {}).status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertEqual(self.client.patch(f'/api/v1/attendance/{att.id}/', {'status': 'ABSENT'}).status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertEqual(self.client.delete(f'/api/v1/attendance/{att.id}/').status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

        # Guard2 cannot view Guard1's attendance
        self.client.force_authenticate(user=self.guard_user2)
        self.assertEqual(self.client.get('/api/v1/attendance/my-attendance/').data['data']['count'], 0)
        self.assertEqual(self.client.get(f'/api/v1/attendance/{att.id}/').status_code, status.HTTP_404_NOT_FOUND)

    def test_mark_absent_duties_command_and_idempotency(self):
        out = StringIO()
        after_grace = self._local_dt(9, 20)
        call_command('mark_absent_duties', as_of=after_grace.isoformat(), stdout=out)
        att = Attendance.objects.get(schedule=self.schedule1)
        self.assertEqual(att.status, AttendanceStatus.ABSENT)
        self.assertIsNone(att.check_in_time)

        # Re-running does not create duplicates or fail
        out2 = StringIO()
        call_command('mark_absent_duties', as_of=after_grace.isoformat(), stdout=out2)
        self.assertIn('0 schedule(s)', out2.getvalue())

        # Check-in rejected once marked ABSENT
        self.client.force_authenticate(user=self.guard_user1)
        with patch('apps.attendance.services.timezone.now', return_value=self._local_dt(9, 25)):
            res = self.client.post(
                '/api/v1/attendance/check-in/',
                {'schedule_id': self.schedule1.id, 'latitude': '12.9716000', 'longitude': '77.5946000'},
            )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
