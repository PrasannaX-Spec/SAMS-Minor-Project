from datetime import time
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.guards.models import Guard
from apps.notifications.models import Notification, NotificationType
from apps.requests.models import RequestStatus
from apps.scheduling.models import DutySchedule
from apps.sites.models import Site

User = get_user_model()


class RequestAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username='admin_req', email='admin_req@example.com', password='StrongPassword123!', role=UserRole.ADMIN
        )
        self.client_a_user = User.objects.create_user(
            username='client_req_a', email='client_req_a@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.client_b_user = User.objects.create_user(
            username='client_req_b', email='client_req_b@example.com', password='StrongPassword123!', role=UserRole.CLIENT
        )
        self.guard_user1 = User.objects.create_user(
            username='guard_req1', email='guard_req1@example.com', password='StrongPassword123!', role=UserRole.GUARD
        )

        self.client_a = Client.objects.create(user=self.client_a_user, company_name='Client A')
        self.client_b = Client.objects.create(user=self.client_b_user, company_name='Client B')
        self.guard1 = Guard.objects.create(user=self.guard_user1, full_name='Guard Req 1', phone_number='9000000031')
        self.site_a = Site.objects.create(
            client=self.client_a, site_name='Site A', address='Addr A',
            latitude=Decimal('12.9716000'), longitude=Decimal('77.5946000'), geofence_radius=Decimal('100.00')
        )
        self.schedule_a = DutySchedule.objects.create(
            guard=self.guard1, client=self.client_a, site=self.site_a,
            duty_date=timezone.localdate(), start_time=time(9, 0), end_time=time(17, 0)
        )

    def test_request_lifecycle_and_resolution_lock(self):
        self.client.force_authenticate(user=self.guard_user1)
        res = self.client.post(
            '/api/v1/requests/',
            {
                'site': self.site_a.id,
                'title': 'Flashlight Replacement',
                'description': 'Need a replacement rechargeable torch for night shift.',
            },
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        req_id = res.data['data']['id']
        self.assertEqual(res.data['data']['status'], RequestStatus.SUBMITTED)

        self.client.force_authenticate(user=self.admin_user)
        resp = self.client.post(
            f'/api/v1/requests/{req_id}/respond/',
            {'admin_response': 'New flashlight issued at desk.', 'status': RequestStatus.RESOLVED},
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['data']['status'], RequestStatus.RESOLVED)

        # Cannot revert RESOLVED back to RESPONDED
        revert = self.client.post(
            f'/api/v1/requests/{req_id}/respond/',
            {'admin_response': 'Reverting', 'status': RequestStatus.RESPONDED},
        )
        self.assertEqual(revert.status_code, status.HTTP_400_BAD_REQUEST)

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.guard_user1,
                notification_type=NotificationType.REQUEST,
                related_object_id=req_id,
            ).exists()
        )

        self.client.force_authenticate(user=self.client_a_user)
        self.assertEqual(self.client.get('/api/v1/requests/').data['data']['count'], 1)
        self.client.force_authenticate(user=self.client_b_user)
        self.assertEqual(self.client.get('/api/v1/requests/').data['data']['count'], 0)
