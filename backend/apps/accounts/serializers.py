from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import UserRole

User = get_user_model()


class UserSummarySerializer(serializers.ModelSerializer):
    """Read-only safe representation of a User (never exposes password hash)."""

    client_id = serializers.SerializerMethodField()
    guard_id = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'client_id',
            'guard_id',
            'last_login',
            'date_joined',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields

    def get_client_id(self, obj):
        profile = getattr(obj, 'client_profile', None)
        return profile.id if profile else None

    def get_guard_id(self, obj):
        profile = getattr(obj, 'guard_profile', None)
        return profile.id if profile else None


class MeUpdateSerializer(serializers.ModelSerializer):
    """Allow authenticated user to update basic non-privileged profile fields."""

    class Meta:
        model = User
        fields = ['first_name', 'last_name']


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Authenticate user, embed role claims, and enforce active profile checks."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['role'] = user.role
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user

        if not user.is_active:
            raise AuthenticationFailed('Account is inactive. Contact administrator.')

        if user.role == UserRole.CLIENT:
            profile = getattr(user, 'client_profile', None)
            if profile is not None and not profile.is_active:
                raise AuthenticationFailed('Client account is deactivated. Contact administrator.')

        if user.role == UserRole.GUARD:
            profile = getattr(user, 'guard_profile', None)
            if profile is not None and not profile.is_active:
                raise AuthenticationFailed('Guard account is deactivated. Contact administrator.')

        return {
            'access': data['access'],
            'refresh': data['refresh'],
            'user': UserSummarySerializer(user).data,
        }


class CustomTokenRefreshSerializer(TokenRefreshSerializer):
    """Refresh access token using valid non-blacklisted refresh token."""


class LogoutSerializer(serializers.Serializer):
    """Blacklist the provided refresh token on logout."""

    refresh = serializers.CharField(required=True)

    def validate(self, attrs):
        self.token = attrs['refresh']
        return attrs

    def save(self, **kwargs):
        try:
            token = RefreshToken(self.token)
            token.blacklist()
        except TokenError as exc:
            raise serializers.ValidationError({'refresh': 'Invalid or expired refresh token.'}) from exc


class ChangePasswordSerializer(serializers.Serializer):
    """Allow authenticated users to change their own password."""

    current_password = serializers.CharField(write_only=True, required=True)
    new_password = serializers.CharField(write_only=True, required=True)

    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Current password is incorrect.')
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context['request'].user)
        return value

    def save(self, **kwargs):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save(update_fields=['password', 'updated_at'])
        return user
