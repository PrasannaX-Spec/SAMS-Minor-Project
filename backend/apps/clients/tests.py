from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.sites.models import Site

User = get_user_model()


class ClientAndSiteIsolationTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin',
            email='admin@example.com',
            password='StrongPassword123!',
            role=UserRole.ADMIN,
        )
        self.client_a_user = User.objects.create_user(
            username='client_a',
            email='clienta@example.com',
            password='StrongPassword123!',
            role=UserRole.CLIENT,
        )
        self.client_a = Client.objects.create(user=self.client_a_user, company_name='Alpha Corp')
        self.site_a = Site.objects.create(
            client=self.client_a,
            site_name='Alpha HQ',
            address='100 Alpha St',
            latitude='12.9716000',
            longitude='77.5946000',
            geofence_radius='150.00',
        )

        self.client_b_user = User.objects.create_user(
            username='client_b',
            email='clientb@example.com',
            password='StrongPassword123!',
            role=UserRole.CLIENT,
        )
        self.client_b = Client.objects.create(user=self.client_b_user, company_name='Beta Corp')
        self.site_b = Site.objects.create(
            client=self.client_b,
            site_name='Beta Warehouse',
            address='200 Beta Rd',
            latitude='13.0827000',
            longitude='80.2707000',
            geofence_radius='200.00',
        )

    def test_admin_create_update_deactivate_client(self):
        self.client.force_authenticate(user=self.admin)
        create_res = self.client.post(
            '/api/v1/clients/',
            {
                'username': 'client_c',
                'email': 'clientc@example.com',
                'password': 'StrongPassword123!',
                'company_name': 'Gamma Ltd',
                'contact_person': 'Ravi',
            },
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        client_c_id = create_res.data['data']['id']

        # Deactivate preserves record and blocks login
        deact_res = self.client.post(f'/api/v1/clients/{client_c_id}/deactivate/')
        self.assertEqual(deact_res.status_code, status.HTTP_200_OK)
        self.assertFalse(deact_res.data['data']['is_active'])

        self.client.force_authenticate(user=None)
        login_res = self.client.post('/api/v1/auth/login/', {'username': 'client_c', 'password': 'StrongPassword123!'})
        self.assertEqual(login_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Hard delete disabled
        self.client.force_authenticate(user=self.admin)
        del_res = self.client.delete(f'/api/v1/clients/{client_c_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_site_validation_rejects_bad_coords_geofence_and_inactive_client(self):
        self.client.force_authenticate(user=self.admin)

        bad_lat = self.client.post(
            '/api/v1/sites/',
            {
                'client': self.client_a.id,
                'site_name': 'Bad Lat',
                'address': 'Nowhere',
                'latitude': '95.0',
                'longitude': '77.0',
                'geofence_radius': '100.00',
            },
        )
        self.assertEqual(bad_lat.status_code, status.HTTP_400_BAD_REQUEST)

        bad_radius = self.client.post(
            '/api/v1/sites/',
            {
                'client': self.client_a.id,
                'site_name': 'Bad Radius',
                'address': 'Nowhere',
                'latitude': '12.0',
                'longitude': '77.0',
                'geofence_radius': '0',
            },
        )
        self.assertEqual(bad_radius.status_code, status.HTTP_400_BAD_REQUEST)

        self.client.post(f'/api/v1/clients/{self.client_b.id}/deactivate/')
        inactive_client_site = self.client.post(
            '/api/v1/sites/',
            {
                'client': self.client_b.id,
                'site_name': 'Inactive Client Site',
                'address': 'Blocked',
                'latitude': '12.0',
                'longitude': '77.0',
                'geofence_radius': '100.00',
            },
        )
        self.assertEqual(inactive_client_site.status_code, status.HTTP_400_BAD_REQUEST)

    def test_strict_client_isolation_for_clients_and_sites(self):
        self.client.force_authenticate(user=self.client_a_user)

        # Client A can only see Client A
        list_clients = self.client.get('/api/v1/clients/')
        self.assertEqual(list_clients.status_code, status.HTTP_200_OK)
        self.assertEqual(list_clients.data['data']['count'], 1)
        self.assertEqual(list_clients.data['data']['results'][0]['id'], self.client_a.id)

        # Client A cannot access Client B by ID
        self.assertEqual(self.client.get(f'/api/v1/clients/{self.client_b.id}/').status_code, status.HTTP_404_NOT_FOUND)

        # Client A cannot see Client B's site even when tampering with ?client= query param
        tamper_list = self.client.get(f'/api/v1/sites/?client={self.client_b.id}')
        self.assertEqual(tamper_list.status_code, status.HTTP_200_OK)
        self.assertEqual(tamper_list.data['data']['count'], 0)

        # Client A cannot retrieve Client B's site by ID
        self.assertEqual(self.client.get(f'/api/v1/sites/{self.site_b.id}/').status_code, status.HTTP_404_NOT_FOUND)

        # Client A cannot create or update sites (read-only)
        create_site = self.client.post(
            '/api/v1/sites/',
            {
                'client': self.client_a.id,
                'site_name': 'Sneaky Site',
                'address': 'Addr',
                'latitude': '12.0',
                'longitude': '77.0',
                'geofence_radius': '100.00',
            },
        )
        self.assertEqual(create_site.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.patch(f'/api/v1/sites/{self.site_a.id}/', {'site_name': 'Hacked'}).status_code,
            status.HTTP_403_FORBIDDEN,
        )
