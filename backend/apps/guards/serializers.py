from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers

from apps.accounts.models import UserRole
from apps.guards.models import Guard

User = get_user_model()


class GuardReadSerializer(serializers.ModelSerializer):
    """Full read serializer for Admin and the Guard themselves."""

    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    user_is_active = serializers.BooleanField(source='user.is_active', read_only=True)

    class Meta:
        model = Guard
        fields = [
            'id',
            'user_id',
            'username',
            'email',
            'user_is_active',
            'full_name',
            'phone_number',
            'address',
            'emergency_contact_name',
            'emergency_contact_phone',
            'date_of_birth',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class GuardClientSummarySerializer(serializers.ModelSerializer):
    """Scoped read serializer for Client viewing guards assigned to their sites."""

    class Meta:
        model = Guard
        fields = [
            'id',
            'full_name',
            'phone_number',
            'is_active',
        ]
        read_only_fields = fields


class GuardCreateSerializer(serializers.Serializer):
    """Admin serializer to create a GUARD User and Guard profile atomically."""

    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default='')
    full_name = serializers.CharField(max_length=255)
    phone_number = serializers.CharField(max_length=20)
    address = serializers.CharField(required=False, allow_null=True, allow_blank=True)
    emergency_contact_name = serializers.CharField(max_length=255, required=False, allow_null=True, allow_blank=True)
    emergency_contact_phone = serializers.CharField(max_length=20, required=False, allow_null=True, allow_blank=True)
    date_of_birth = serializers.DateField(required=False, allow_null=True)

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('A user with this username already exists.')
        return value

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            role=UserRole.GUARD,
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            is_active=True,
        )
        return Guard.objects.create(
            user=user,
            full_name=validated_data['full_name'],
            phone_number=validated_data['phone_number'],
            address=validated_data.get('address') or None,
            emergency_contact_name=validated_data.get('emergency_contact_name') or None,
            emergency_contact_phone=validated_data.get('emergency_contact_phone') or None,
            date_of_birth=validated_data.get('date_of_birth'),
            is_active=True,
        )


class GuardUpdateSerializer(serializers.ModelSerializer):
    """Admin serializer to update Guard profile and linked user email/active status."""

    email = serializers.EmailField(max_length=254, required=False)

    class Meta:
        model = Guard
        fields = [
            'email',
            'full_name',
            'phone_number',
            'address',
            'emergency_contact_name',
            'emergency_contact_phone',
            'date_of_birth',
            'is_active',
        ]

    def validate_email(self, value):
        user = self.instance.user
        if User.objects.filter(email__iexact=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value

    @transaction.atomic
    def update(self, instance, validated_data):
        email = validated_data.pop('email', None)
        is_active = validated_data.get('is_active')

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        user_fields_to_update = []
        if email is not None and instance.user.email != email:
            instance.user.email = email
            user_fields_to_update.append('email')
        if is_active is not None and instance.user.is_active != is_active:
            instance.user.is_active = is_active
            user_fields_to_update.append('is_active')
        if user_fields_to_update:
            user_fields_to_update.append('updated_at')
            instance.user.save(update_fields=user_fields_to_update)

        return instance
