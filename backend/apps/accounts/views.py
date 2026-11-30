from django.contrib.auth import get_user_model
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.serializers import (
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    CustomTokenRefreshSerializer,
    LogoutSerializer,
    MeUpdateSerializer,
    UserSummarySerializer,
)
from apps.core.permissions import IsActiveAuthenticated, IsAdminRole
from apps.core.responses import success_response

User = get_user_model()


class LoginView(TokenObtainPairView):
    """Authenticate credentials and issue access + refresh JWT tokens."""

    permission_classes = [AllowAny]
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            raise InvalidToken(exc.args[0]) from exc
        return success_response(
            data=serializer.validated_data,
            message='Login successful',
            status_code=status.HTTP_200_OK,
        )


class RefreshTokenView(TokenRefreshView):
    """Issue a new access token (and rotated refresh token) from a refresh token."""

    permission_classes = [AllowAny]
    serializer_class = CustomTokenRefreshSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            raise InvalidToken(exc.args[0]) from exc
        return success_response(
            data=serializer.validated_data,
            message='Token refreshed successfully',
            status_code=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    """Logout user by blacklisting the submitted refresh token."""

    permission_classes = [IsActiveAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(data={}, message='Logout successful', status_code=status.HTTP_200_OK)


class MeView(APIView):
    """Retrieve or update the authenticated user's own basic info."""

    permission_classes = [IsActiveAuthenticated]

    def get(self, request):
        return success_response(
            data=UserSummarySerializer(request.user).data,
            message='User profile retrieved successfully',
        )

    def patch(self, request):
        serializer = MeUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(
            data=UserSummarySerializer(request.user).data,
            message='User profile updated successfully',
        )


class ChangePasswordView(APIView):
    """Allow an authenticated user to update their password."""

    permission_classes = [IsActiveAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(data={}, message='Password changed successfully')


class AdminUserListView(generics.ListAPIView):
    """Admin-only listing of system users with role and status filtering."""

    permission_classes = [IsAdminRole]
    serializer_class = UserSummarySerializer
    queryset = User.objects.select_related('client_profile', 'guard_profile').all()
    filterset_fields = ['role', 'is_active']
    search_fields = ['username', 'email', 'first_name', 'last_name']
    ordering_fields = ['id', 'username', 'created_at', 'role']
