from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from apps.accounts.models import UserRole

User = get_user_model()


class AuthenticationAndRBACTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin1',
            email='admin1@example.com',
            password='StrongPassword123!',
            role=UserRole.ADMIN,
        )
        self.client_user = User.objects.create_user(
            username='client1',
            email='client1@example.com',
            password='StrongPassword123!',
            role=UserRole.CLIENT,
        )
        self.guard_user = User.objects.create_user(
            username='guard1',
            email='guard1@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.login_url = reverse('accounts:login')
        self.refresh_url = reverse('accounts:token-refresh')
        self.logout_url = reverse('accounts:logout')
        self.me_url = reverse('accounts:me')
        self.users_url = reverse('accounts:user-list')

    def test_health_check_public(self):
        res = self.client.get(reverse('health-check'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['success'])
        self.assertEqual(res.data['data']['status'], 'ok')

    def test_invalid_role_rejected_at_model_manager(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(
                username='sup1',
                email='sup1@example.com',
                password='StrongPassword123!',
                role='SUPERVISOR',
            )

    def test_login_returns_jwt_and_no_password_hash(self):
        res = self.client.post(self.login_url, {'username': 'admin1', 'password': 'StrongPassword123!'})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data['success'])
        self.assertIn('access', res.data['data'])
        self.assertIn('refresh', res.data['data'])
        user_payload = res.data['data']['user']
        self.assertEqual(user_payload['role'], UserRole.ADMIN)
        self.assertNotIn('password', user_payload)

        decoded = AccessToken(res.data['data']['access'])
        self.assertEqual(decoded['role'], UserRole.ADMIN)

    def test_login_invalid_credentials_standard_error(self):
        res = self.client.post(self.login_url, {'username': 'admin1', 'password': 'WrongPassword!'})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(res.data['success'])
        self.assertIsNone(res.data['data'])

    def test_inactive_user_cannot_login(self):
        self.guard_user.is_active = False
        self.guard_user.save(update_fields=['is_active'])
        res = self.client.post(self.login_url, {'username': 'guard1', 'password': 'StrongPassword123!'})
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(res.data['success'])

    def test_refresh_and_logout_blacklist(self):
        login_res = self.client.post(self.login_url, {'username': 'guard1', 'password': 'StrongPassword123!'})
        access = login_res.data['data']['access']
        refresh = login_res.data['data']['refresh']

        # Refresh rotates token and returns a new access & refresh token
        refresh_res = self.client.post(self.refresh_url, {'refresh': refresh})
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        new_refresh = refresh_res.data['data']['refresh']

        # Old rotated refresh token must now be blacklisted
        reuse_old = self.client.post(self.refresh_url, {'refresh': refresh})
        self.assertEqual(reuse_old.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(reuse_old.data['success'])

        # Logout blacklists the active refresh token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        logout_res = self.client.post(self.logout_url, {'refresh': new_refresh})
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)
        self.assertTrue(logout_res.data['success'])

        # Using blacklisted refresh token fails
        after_logout = self.client.post(self.refresh_url, {'refresh': new_refresh})
        self.assertEqual(after_logout.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_and_expired_token_handling(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer not.a.valid.jwt')
        res = self.client.get(self.me_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(res.data['success'])

        token = RefreshToken.for_user(self.guard_user).access_token
        token.set_exp(lifetime=timedelta(seconds=-10))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(token)}')
        expired_res = self.client.get(self.me_url)
        self.assertEqual(expired_res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(expired_res.data['success'])

    def test_me_endpoint_and_cannot_escalate_role(self):
        login_res = self.client.post(self.login_url, {'username': 'guard1', 'password': 'StrongPassword123!'})
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {login_res.data["data"]["access"]}')

        patch_res = self.client.patch(
            self.me_url,
            {'first_name': 'Updated', 'role': UserRole.ADMIN, 'is_active': False},
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.guard_user.refresh_from_db()
        self.assertEqual(self.guard_user.first_name, 'Updated')
        self.assertEqual(self.guard_user.role, UserRole.GUARD)
        self.assertTrue(self.guard_user.is_active)

    def test_admin_only_user_list_blocks_client_and_guard(self):
        self.client.force_authenticate(user=self.guard_user)
        self.assertEqual(self.client.get(self.users_url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.client_user)
        self.assertEqual(self.client.get(self.users_url).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.admin)
        admin_res = self.client.get(self.users_url)
        self.assertEqual(admin_res.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_res.data['data']['count'], 3)
