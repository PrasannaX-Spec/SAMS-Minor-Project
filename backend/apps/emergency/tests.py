from datetime import time
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.emergency.models import EmergencyAlertStatus
from apps.guards.models import Guard
from apps.notifications.models import Notification, NotificationType
from apps.scheduling.models import DutySchedule
from apps.sites.models import Site

User = get_user_model()


class EmergencyAlertAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username='admin_emg', email='admin_emg@example.com', password='StrongPassword123!', role=UserRole.ADMIN
        )
        self.client_a_user = User.objects.create_user(
            username='client_emg_a', email='client_emg_a@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.client_b_user = User.objects.create_user(
            username='client_emg_b', email='client_emg_b@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.guard_user1 = User.objects.create_user(
            username='guard_emg1', email='guard_emg1@example.com', password='StrongPassword123!', role=UserRole.GUARD
        )
        self.guard_user2 = User.objects.create_user(
            username='guard_emg2', email='guard_emg2@example.com', password='StrongPassword123!', role=UserRole.GUARD
        )

        self.client_a = Client.objects.create(user=self.client_a_user, company_name='Client A')
        self.client_b = Client.objects.create(user=self.client_b_user, company_name='Client B')
        self.guard1 = Guard.objects.create(user=self.guard_user1, full_name='Guard Emg 1', phone_number='9000000011')
        self.guard2 = Guard.objects.create(user=self.guard_user2, full_name='Guard Emg 2', phone_number='9000000012')

        self.site_a = Site.objects.create(
            client=self.client_a, site_name='Site A', address='Addr A',
            latitude=Decimal('12.9716000'), longitude=Decimal('77.5946000'), geofence_radius=Decimal('100.00')
        )
        self.site_b = Site.objects.create(
            client=self.client_b, site_name='Site B', address='Addr B',
            latitude=Decimal('13.0000000'), longitude=Decimal('77.6000000'), geofence_radius=Decimal('100.00')
        )
        self.schedule_a = DutySchedule.objects.create(
            guard=self.guard1, client=self.client_a, site=self.site_a,
            duty_date=timezone.localdate(), start_time=time(9, 0), end_time=time(17, 0)
        )

    def test_guard_submit_admin_respond_client_isolation_and_notification(self):
        self.client.force_authenticate(user=self.guard_user1)
        res = self.client.post(
            '/api/v1/emergency-alerts/',
            {
                'schedule': self.schedule_a.id,
                'description': 'Intrusion near main gate',
                'latitude': '12.9716000',
                'longitude': '77.5946000',
            },
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        alert_id = res.data['data']['id']
        self.assertEqual(res.data['data']['status'], EmergencyAlertStatus.PENDING)
        self.assertEqual(res.data['data']['site'], self.site_a.id)

        # Client cannot submit or respond
        self.client.force_authenticate(user=self.client_a_user)
        self.assertEqual(self.client.post('/api/v1/emergency-alerts/', {'description': 'x'}).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            self.client.post(f'/api/v1/emergency-alerts/{alert_id}/respond/', {'admin_response': 'x'}).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Admin responds -> status ACKNOWLEDGED & persistent notification created for Guard1
        self.client.force_authenticate(user=self.admin_user)
        resp = self.client.post(
            f'/api/v1/emergency-alerts/{alert_id}/respond/',
            {'admin_response': 'Backup unit dispatched.', 'status': EmergencyAlertStatus.ACKNOWLEDGED},
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['data']['status'], EmergencyAlertStatus.ACKNOWLEDGED)

        notif = Notification.objects.get(recipient=self.guard_user1, related_object_id=alert_id)
        self.assertEqual(notif.notification_type, NotificationType.EMERGENCY_ALERT)
        self.assertEqual(notif.message, 'Backup unit dispatched.')

        # Client A sees own site alert & Admin response; Client B sees nothing
        self.client.force_authenticate(user=self.client_a_user)
        client_a_list = self.client.get('/api/v1/emergency-alerts/')
        self.assertEqual(client_a_list.data['data']['count'], 1)
        self.assertEqual(client_a_list.data['data']['results'][0]['admin_response'], 'Backup unit dispatched.')

        self.client.force_authenticate(user=self.client_b_user)
        self.assertEqual(self.client.get('/api/v1/emergency-alerts/').data['data']['count'], 0)
        self.assertEqual(self.client.get(f'/api/v1/emergency-alerts/{alert_id}/').status_code, status.HTTP_404_NOT_FOUND)

        # Guard2 sees nothing
        self.client.force_authenticate(user=self.guard_user2)
        self.assertEqual(self.client.get('/api/v1/emergency-alerts/').data['data']['count'], 0)
