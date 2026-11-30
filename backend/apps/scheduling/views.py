from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, PermissionDenied, ValidationError

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole
from apps.core.responses import success_response
from apps.guards.models import Guard
from apps.scheduling.filters import DutyScheduleFilter
from apps.scheduling.models import DutySchedule, ScheduleStatus
from apps.scheduling.serializers import DutyScheduleReadSerializer, DutyScheduleWriteSerializer
from apps.scheduling.services import schedule_has_attendance
from apps.sites.models import Site


class DutyScheduleViewSet(viewsets.ModelViewSet):
    """
    Manage Guard-Site Duty Schedules.
    - ADMIN: create, list, retrieve, update, cancel, and query by guard/client/site.
    - CLIENT: read-only access strictly to schedules for Client's own sites.
    - GUARD: read-only access strictly to own assigned schedules.
    Hard deletion is disabled to preserve schedule history.
    """

    queryset = DutySchedule.objects.select_related('guard', 'guard__user', 'client', 'client__user', 'site').all()
    filterset_class = DutyScheduleFilter
    search_fields = ['guard__full_name', 'client__company_name', 'site__site_name']
    ordering_fields = ['id', 'duty_date', 'start_time', 'status', 'created_at']
    http_method_names = ['get', 'post', 'patch', 'put', 'head', 'options']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'cancel', 'destroy']:
            return [IsAdminRole()]
        return [IsActiveAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.CLIENT:
            return qs.filter(site__client__user=user)
        if user.role == UserRole.GUARD:
            return qs.filter(guard__user=user)
        return qs.none()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return DutyScheduleWriteSerializer
        return DutyScheduleReadSerializer

    def _paginated_or_list_response(self, queryset):
        filtered_qs = self.filter_queryset(queryset)
        page = self.paginate_queryset(filtered_qs)
        if page is not None:
            serializer = DutyScheduleReadSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = DutyScheduleReadSerializer(filtered_qs, many=True)
        return success_response(data=serializer.data, message='Schedules retrieved successfully')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        schedule = serializer.save()
        return success_response(
            data=DutyScheduleReadSerializer(schedule).data,
            message='Duty schedule created successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=DutyScheduleReadSerializer(instance).data,
            message='Duty schedule retrieved successfully',
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        schedule = serializer.save()
        return success_response(
            data=DutyScheduleReadSerializer(schedule).data,
            message='Duty schedule updated successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail='Permanent deletion is disabled. Use cancel instead.')

    @action(detail=True, methods=['post'], url_path='cancel')
    @transaction.atomic
    def cancel(self, request, pk=None):
        schedule = DutySchedule.objects.select_for_update().get(pk=self.get_object().pk)
        if schedule.status == ScheduleStatus.CANCELLED:
            raise ValidationError({'status': 'Schedule is already cancelled.'})
        if schedule.status == ScheduleStatus.COMPLETED:
            raise ValidationError({'status': 'Completed schedules cannot be cancelled.'})
        if schedule_has_attendance(schedule):
            raise ValidationError('Cannot cancel a duty schedule that already has attendance records.')

        schedule.status = ScheduleStatus.CANCELLED
        schedule.save(update_fields=['status', 'updated_at'])
        return success_response(
            data=DutyScheduleReadSerializer(schedule).data,
            message='Duty schedule cancelled successfully',
        )

    @action(detail=False, methods=['get'], url_path=r'by-guard/(?P<guard_id>\d+)')
    def by_guard(self, request, guard_id=None):
        guard = get_object_or_404(Guard, pk=guard_id)
        if request.user.role == UserRole.GUARD and guard.user_id != request.user.id:
            raise PermissionDenied('You may only view your own duty schedules.')
        qs = self.get_queryset().filter(guard=guard)
        return self._paginated_or_list_response(qs)

    @action(detail=False, methods=['get'], url_path=r'by-client/(?P<client_id>\d+)')
    def by_client(self, request, client_id=None):
        if request.user.role == UserRole.GUARD:
            raise PermissionDenied('Guards cannot browse client schedules.')
        client = get_object_or_404(Client, pk=client_id)
        if request.user.role == UserRole.CLIENT and client.user_id != request.user.id:
            raise PermissionDenied('You may only view schedules for your own client account.')
        qs = self.get_queryset().filter(client=client)
        return self._paginated_or_list_response(qs)

    @action(detail=False, methods=['get'], url_path=r'by-site/(?P<site_id>\d+)')
    def by_site(self, request, site_id=None):
        site = get_object_or_404(Site.objects.select_related('client'), pk=site_id)
        if request.user.role == UserRole.CLIENT and site.client.user_id != request.user.id:
            raise PermissionDenied('You may only view schedules for your own sites.')
        qs = self.get_queryset().filter(site=site)
        return self._paginated_or_list_response(qs)
