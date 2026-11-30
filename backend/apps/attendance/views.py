from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed

from apps.accounts.models import UserRole
from apps.attendance.filters import AttendanceFilter
from apps.attendance.models import Attendance
from apps.attendance.serializers import (
    AttendanceReadSerializer,
    CheckInRequestSerializer,
    CheckOutRequestSerializer,
)
from apps.attendance.services import perform_check_in, perform_check_out
from apps.core.permissions import IsAdminOrGuardReadOnly, IsGuardRole
from apps.core.responses import success_response


class AttendanceViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    System-controlled Attendance endpoints.
    - ADMIN: read-only view of all guards' attendance records.
    - GUARD: check-in, check-out, and read-only view of own attendance records.
    - CLIENT: explicitly forbidden (no attendance viewing approved).
    - Manual POST/PUT/PATCH/DELETE on attendance records are disabled.
    """

    queryset = Attendance.objects.select_related(
        'guard',
        'guard__user',
        'schedule',
        'schedule__client',
        'schedule__site',
    ).all()
    serializer_class = AttendanceReadSerializer
    filterset_class = AttendanceFilter
    search_fields = ['guard__full_name', 'schedule__site__site_name', 'schedule__client__company_name']
    ordering_fields = ['id', 'check_in_time', 'check_out_time', 'status', 'created_at']
    http_method_names = ['get', 'post', 'head', 'options']

    def get_permissions(self):
        if self.action in ['check_in', 'check_out', 'my_attendance']:
            return [IsGuardRole()]
        return [IsAdminOrGuardReadOnly()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.GUARD:
            return qs.filter(guard__user=user)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'check_in':
            return CheckInRequestSerializer
        if self.action == 'check_out':
            return CheckOutRequestSerializer
        return AttendanceReadSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=AttendanceReadSerializer(instance).data,
            message='Attendance record retrieved successfully',
        )

    def create(self, request, *args, **kwargs):
        raise MethodNotAllowed(
            'POST',
            detail='Manual attendance creation is disabled. Use /api/v1/attendance/check-in/ instead.',
        )

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed('PUT', detail='Attendance records are immutable and cannot be edited.')

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed('PATCH', detail='Attendance records are immutable and cannot be edited.')

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Attendance records are immutable and cannot be deleted.')

    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        serializer = CheckInRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        attendance, geofence = perform_check_in(
            user=request.user,
            schedule_id=serializer.validated_data['resolved_schedule_id'],
            latitude=serializer.validated_data['latitude'],
            longitude=serializer.validated_data['longitude'],
        )
        data = AttendanceReadSerializer(attendance).data
        data['geofence_verification'] = {
            'verified': geofence.is_within_geofence,
            'distance_meters': geofence.distance_meters,
            'allowed_radius_meters': geofence.allowed_radius_meters,
        }
        return success_response(
            data=data,
            message='Checked in successfully',
            status_code=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=['post'], url_path='check-out')
    def check_out(self, request):
        serializer = CheckOutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        attendance, geofence = perform_check_out(
            user=request.user,
            latitude=serializer.validated_data['latitude'],
            longitude=serializer.validated_data['longitude'],
            schedule_id=serializer.validated_data.get('schedule_id'),
            attendance_id=serializer.validated_data.get('attendance_id'),
        )
        data = AttendanceReadSerializer(attendance).data
        data['geofence_verification'] = {
            'verified': geofence.is_within_geofence,
            'distance_meters': geofence.distance_meters,
            'allowed_radius_meters': geofence.allowed_radius_meters,
        }
        return success_response(
            data=data,
            message='Checked out successfully',
            status_code=status.HTTP_200_OK,
        )

    @action(detail=False, methods=['get'], url_path='my-attendance')
    def my_attendance(self, request):
        queryset = self.filter_queryset(
            self.get_queryset().filter(guard__user=request.user)
        )
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = AttendanceReadSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = AttendanceReadSerializer(queryset, many=True)
        return success_response(
            data=serializer.data,
            message='Personal attendance history retrieved successfully',
        )
