from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, PermissionDenied

from apps.accounts.models import UserRole
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole, IsGuardRole
from apps.core.responses import success_response
from apps.guards.models import Guard
from apps.notifications.services import respond_and_notify


class BaseOperationalReportViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """
    Shared ViewSet behavior for Guard-submitted operational records (Incidents & Requests).
    - GUARD: submit record and view own records.
    - ADMIN: view all records and respond/update status (triggers Guard notification).
    - CLIENT: read-only access strictly to records belonging to own sites.
    """

    http_method_names = ['get', 'post', 'head', 'options']

    create_serializer_class = None
    read_serializer_class = None
    respond_serializer_class = None
    resource_label = 'Record'
    notification_type = None
    related_object_type = None
    resolved_status = None

    def get_permissions(self):
        if self.action == 'create':
            return [IsGuardRole()]
        if self.action == 'respond':
            return [IsAdminRole()]
        return [IsActiveAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return qs
        if user.role == UserRole.GUARD:
            return qs.filter(guard__user=user)
        if user.role == UserRole.CLIENT:
            return qs.filter(site__client__user=user)
        return qs.none()

    def get_serializer_class(self):
        if self.action == 'create':
            return self.create_serializer_class
        if self.action == 'respond':
            return self.respond_serializer_class
        return self.read_serializer_class

    def create(self, request, *args, **kwargs):
        guard = Guard.objects.select_related('user').filter(user=request.user).first()
        if guard is None or not guard.is_active:
            raise PermissionDenied(f'Active guard profile is required to submit a {self.resource_label.lower()}.')

        serializer = self.get_serializer(data=request.data, context={'guard': guard, 'request': request})
        serializer.is_valid(raise_exception=True)
        record = serializer.save()
        return success_response(
            data=self.read_serializer_class(record).data,
            message=f'{self.resource_label} submitted successfully',
            status_code=status.HTTP_201_CREATED,
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        return success_response(
            data=self.read_serializer_class(instance).data,
            message=f'{self.resource_label} retrieved successfully',
        )

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed('DELETE', detail=f'{self.resource_label} history cannot be deleted.')

    @action(detail=True, methods=['post'], url_path='respond')
    def respond(self, request, pk=None):
        record = self.get_object()
        serializer = self.respond_serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_status = serializer.validated_data['status']
        updated_record = respond_and_notify(
            model_cls=self.queryset.model,
            instance_pk=record.id,
            admin_response=serializer.validated_data['admin_response'],
            target_status=target_status,
            resolved_status=self.resolved_status,
            notification_type=self.notification_type,
            related_object_type=self.related_object_type,
            notification_title=f'{self.resource_label} #{record.id} {target_status.title()}',
        )
        return success_response(
            data=self.read_serializer_class(updated_record).data,
            message='Response recorded and guard notified',
        )
