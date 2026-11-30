from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.db.models import Q


class UserRole(models.TextChoices):
    ADMIN = 'ADMIN', 'Admin'
    CLIENT = 'CLIENT', 'Client'
    GUARD = 'GUARD', 'Guard'


class UserManager(BaseUserManager):
    """Custom manager enforcing email uniqueness and valid application roles."""

    use_in_migrations = True

    def _create_user(self, username, email, password, **extra_fields):
        if not username:
            raise ValueError('Username is required.')
        if not email:
            raise ValueError('Email is required.')

        role = extra_fields.get('role', UserRole.GUARD)
        if role not in UserRole.values:
            raise ValueError(f'Invalid role "{role}". Must be one of: {", ".join(UserRole.values)}.')

        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        extra_fields.setdefault('role', UserRole.GUARD)
        return self._create_user(username, email, password, **extra_fields)

    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields['role'] = UserRole.ADMIN
        extra_fields['is_staff'] = True
        extra_fields['is_superuser'] = True
        extra_fields.setdefault('is_active', True)
        return self._create_user(username, email, password, **extra_fields)


class User(AbstractUser):
    """Single shared user model across Admin, Client, and Guard roles."""

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.GUARD,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    REQUIRED_FIELDS = ['email']

    class Meta:
        db_table = 'accounts_user'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['role'], name='idx_accounts_user_role'),
            models.Index(fields=['is_active'], name='idx_accounts_user_active'),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(role__in=UserRole.values),
                name='chk_user_role',
            ),
        ]

    def __str__(self):
        return f'{self.username} ({self.role})'
