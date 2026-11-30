from datetime import date, time

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.guards.models import Guard
from apps.scheduling.models import DutySchedule
from apps.sites.models import Site

User = get_user_model()


class GuardManagementTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin',
            email='admin@example.com',
            password='StrongPassword123!',
            role=UserRole.ADMIN,
        )
        self.client_user = User.objects.create_user(
            username='client_a',
            email='clienta@example.com',
            password='StrongPassword123!',
            role=UserRole.CLIENT,
        )
        self.client_a = Client.objects.create(user=self.client_user, company_name='Alpha Security')
        self.site_a = Site.objects.create(
            client=self.client_a,
            site_name='Alpha Gate',
            address='100 Main Rd',
            latitude='12.9716000',
            longitude='77.5946000',
            geofence_radius='100.00',
        )

        self.guard1_user = User.objects.create_user(
            username='guard1',
            email='guard1@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard1 = Guard.objects.create(
            user=self.guard1_user,
            full_name='Arjun Rao',
            phone_number='9876543210',
            address='Secret Home Address',
        )

        self.guard2_user = User.objects.create_user(
            username='guard2',
            email='guard2@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard2 = Guard.objects.create(
            user=self.guard2_user,
            full_name='Vikram Nair',
            phone_number='9988776655',
        )

        DutySchedule.objects.create(
            guard=self.guard1,
            client=self.client_a,
            site=self.site_a,
            duty_date=date(2026, 12, 5),
            start_time=time(9, 0),
            end_time=time(17, 0),
        )

    def test_admin_create_update_deactivate_guard(self):
        self.client.force_authenticate(user=self.admin)
        create_res = self.client.post(
            '/api/v1/guards/',
            {
                'username': 'guard3',
                'email': 'guard3@example.com',
                'password': 'StrongPassword123!',
                'full_name': 'Kiran Das',
                'phone_number': '9123456780',
            },
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        guard3_id = create_res.data['data']['id']

        patch_res = self.client.patch(f'/api/v1/guards/{guard3_id}/', {'phone_number': '9000011111'})
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['data']['phone_number'], '9000011111')

        deact_res = self.client.post(f'/api/v1/guards/{guard3_id}/deactivate/')
        self.assertEqual(deact_res.status_code, status.HTTP_200_OK)
        self.assertFalse(deact_res.data['data']['is_active'])

        # Deactivated guard cannot log in, and hard DELETE is blocked
        self.assertEqual(self.client.delete(f'/api/v1/guards/{guard3_id}/').status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.client.force_authenticate(user=None)
        login_res = self.client.post('/api/v1/auth/login/', {'username': 'guard3', 'password': 'StrongPassword123!'})
        self.assertEqual(login_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_guard_can_only_view_own_profile(self):
        self.client.force_authenticate(user=self.guard1_user)
        me_res = self.client.get('/api/v1/guards/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['data']['id'], self.guard1.id)

        self.assertEqual(self.client.get(f'/api/v1/guards/{self.guard2.id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.patch(f'/api/v1/guards/{self.guard1.id}/', {'full_name': 'Hack'}).status_code, status.HTTP_403_FORBIDDEN)

    def test_client_sees_only_assigned_guards_without_private_fields(self):
        self.client.force_authenticate(user=self.client_user)
        res = self.client.get('/api/v1/guards/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['data']['count'], 1)
        guard_data = res.data['data']['results'][0]
        self.assertEqual(guard_data['id'], self.guard1.id)
        self.assertNotIn('address', guard_data)
        self.assertEqual(self.client.get(f'/api/v1/guards/{self.guard2.id}/').status_code, status.HTTP_404_NOT_FOUND)
