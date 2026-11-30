from datetime import time
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.guards.models import Guard
from apps.incidents.models import IncidentStatus
from apps.notifications.models import Notification, NotificationType
from apps.scheduling.models import DutySchedule
from apps.sites.models import Site

User = get_user_model()


class IncidentAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username='admin_inc', email='admin_inc@example.com', password='StrongPassword123!', role=UserRole.ADMIN
        )
        self.client_a_user = User.objects.create_user(
            username='client_inc_a', email='client_inc_a@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.client_b_user = User.objects.create_user(
            username='client_inc_b', email='client_inc_b@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.guard_user1 = User.objects.create_user(
            username='guard_inc1', email='guard_inc1@example.com', password='StrongPassword123!', role=UserRole.GUARD
        )

        self.client_a = Client.objects.create(user=self.client_a_user, company_name='Client A')
        self.client_b = Client.objects.create(user=self.client_b_user, company_name='Client B')
        self.guard1 = Guard.objects.create(user=self.guard_user1, full_name='Guard Inc 1', phone_number='9000000021')
        self.site_a = Site.objects.create(
            client=self.client_a, site_name='Site A', address='Addr A',
            latitude=Decimal('12.9716000'), longitude=Decimal('77.5946000'), geofence_radius=Decimal('100.00')
        )
        DutySchedule.objects.create(
            guard=self.guard1, client=self.client_a, site=self.site_a,
            duty_date=timezone.localdate(), start_time=time(9, 0), end_time=time(17, 0)
        )

    def test_incident_lifecycle_and_client_isolation(self):
        self.client.force_authenticate(user=self.guard_user1)
        bad = self.client.post('/api/v1/incidents/', {'title': '   ', 'description': 'details'})
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        res = self.client.post(
            '/api/v1/incidents/',
            {'title': 'Broken Perimeter Light', 'description': 'Floodlight at east fence is out.'},
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        inc_id = res.data['data']['id']
        self.assertEqual(res.data['data']['status'], IncidentStatus.SUBMITTED)
        self.assertEqual(res.data['data']['site'], self.site_a.id)

        self.client.force_authenticate(user=self.admin_user)
        resp = self.client.post(
            f'/api/v1/incidents/{inc_id}/respond/',
            {'admin_response': 'Maintenance team scheduled.', 'status': IncidentStatus.RESPONDED},
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['data']['status'], IncidentStatus.RESPONDED)
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.guard_user1,
                notification_type=NotificationType.INCIDENT,
                related_object_id=inc_id,
            ).exists()
        )

        self.client.force_authenticate(user=self.client_a_user)
        self.assertEqual(self.client.get('/api/v1/incidents/').data['data']['count'], 1)
        self.client.force_authenticate(user=self.client_b_user)
        self.assertEqual(self.client.get('/api/v1/incidents/').data['data']['count'], 0)
        self.assertEqual(self.client.get(f'/api/v1/incidents/{inc_id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.post('/api/v1/incidents/', {'title': 'x', 'description': 'y'}).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.post(f'/api/v1/incidents/{inc_id}/respond/', {'admin_response': 'x'}).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.delete(f'/api/v1/incidents/{inc_id}/').status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
