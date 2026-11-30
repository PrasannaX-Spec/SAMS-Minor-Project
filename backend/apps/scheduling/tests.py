from datetime import date, time
from unittest.mock import patch

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.clients.models import Client
from apps.guards.models import Guard
from apps.scheduling.models import DutySchedule, ScheduleStatus
from apps.sites.models import Site

User = get_user_model()


class DutySchedulingTests(APITestCase):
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
            site_name='Alpha Site',
            address='1 Alpha Way',
            latitude='12.9716000',
            longitude='77.5946000',
            geofence_radius='100.00',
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
            site_name='Beta Site',
            address='2 Beta Way',
            latitude='13.0827000',
            longitude='80.2707000',
            geofence_radius='120.00',
        )

        self.guard1_user = User.objects.create_user(
            username='guard1',
            email='guard1@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard1 = Guard.objects.create(user=self.guard1_user, full_name='Guard One', phone_number='9000000001')

        self.guard2_user = User.objects.create_user(
            username='guard2',
            email='guard2@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard2 = Guard.objects.create(user=self.guard2_user, full_name='Guard Two', phone_number='9000000002')

    def test_create_non_overlapping_and_reject_overlapping_schedules(self):
        self.client.force_authenticate(user=self.admin)

        res1 = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_a.id,
                'site': self.site_a.id,
                'duty_date': '2026-12-10',
                'start_time': '08:00:00',
                'end_time': '12:00:00',
            },
        )
        self.assertEqual(res1.status_code, status.HTTP_201_CREATED)

        # Back-to-back non-overlapping duty succeeds
        res2 = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_b.id,
                'site': self.site_b.id,
                'duty_date': '2026-12-10',
                'start_time': '12:00:00',
                'end_time': '16:00:00',
            },
        )
        self.assertEqual(res2.status_code, status.HTTP_201_CREATED)

        # Overlapping duty rejected
        overlap = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_a.id,
                'site': self.site_a.id,
                'duty_date': '2026-12-10',
                'start_time': '11:00:00',
                'end_time': '14:00:00',
            },
        )
        self.assertEqual(overlap.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reject_invalid_timings_mismatched_site_and_inactive_entities(self):
        self.client.force_authenticate(user=self.admin)

        # End <= start
        bad_time = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_a.id,
                'site': self.site_a.id,
                'duty_date': '2026-12-11',
                'start_time': '14:00:00',
                'end_time': '12:00:00',
            },
        )
        self.assertEqual(bad_time.status_code, status.HTTP_400_BAD_REQUEST)

        # Site belongs to client B while client A is selected
        wrong_site = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_a.id,
                'site': self.site_b.id,
                'duty_date': '2026-12-11',
                'start_time': '08:00:00',
                'end_time': '12:00:00',
            },
        )
        self.assertEqual(wrong_site.status_code, status.HTTP_400_BAD_REQUEST)

        # Inactive guard rejected
        self.client.post(f'/api/v1/guards/{self.guard2.id}/deactivate/')
        inactive_guard = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard2.id,
                'client': self.client_a.id,
                'site': self.site_a.id,
                'duty_date': '2026-12-11',
                'start_time': '08:00:00',
                'end_time': '12:00:00',
            },
        )
        self.assertEqual(inactive_guard.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cancel_schedule_frees_slot_and_preserves_history(self):
        self.client.force_authenticate(user=self.admin)
        sched = DutySchedule.objects.create(
            guard=self.guard1,
            client=self.client_a,
            site=self.site_a,
            duty_date=date(2026, 12, 12),
            start_time=time(9, 0),
            end_time=time(13, 0),
        )

        cancel_res = self.client.post(f'/api/v1/schedules/{sched.id}/cancel/')
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data['data']['status'], ScheduleStatus.CANCELLED)

        # Cannot modify or re-cancel a cancelled schedule
        self.assertEqual(
            self.client.patch(f'/api/v1/schedules/{sched.id}/', {'end_time': '14:00:00'}).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(self.client.post(f'/api/v1/schedules/{sched.id}/cancel/').status_code, status.HTTP_400_BAD_REQUEST)

        # Cancelled slot can be re-scheduled
        resched = self.client.post(
            '/api/v1/schedules/',
            {
                'guard': self.guard1.id,
                'client': self.client_a.id,
                'site': self.site_a.id,
                'duty_date': '2026-12-12',
                'start_time': '09:00:00',
                'end_time': '13:00:00',
            },
        )
        self.assertEqual(resched.status_code, status.HTTP_201_CREATED)

        # Hard delete blocked
        self.assertEqual(self.client.delete(f'/api/v1/schedules/{sched.id}/').status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    @patch('apps.scheduling.serializers.schedule_has_attendance', return_value=True)
    @patch('apps.scheduling.views.schedule_has_attendance', return_value=True)
    def test_cannot_modify_or_cancel_schedule_with_attendance(self, _mock_view_att, _mock_ser_att):
        self.client.force_authenticate(user=self.admin)
        sched = DutySchedule.objects.create(
            guard=self.guard1,
            client=self.client_a,
            site=self.site_a,
            duty_date=date(2026, 12, 13),
            start_time=time(9, 0),
            end_time=time(13, 0),
        )
        self.assertEqual(
            self.client.patch(f'/api/v1/schedules/{sched.id}/', {'end_time': '15:00:00'}).status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            self.client.post(f'/api/v1/schedules/{sched.id}/cancel/').status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_schedule_query_routes_and_role_isolation(self):
        s_a = DutySchedule.objects.create(
            guard=self.guard1,
            client=self.client_a,
            site=self.site_a,
            duty_date=date(2026, 12, 14),
            start_time=time(8, 0),
            end_time=time(12, 0),
        )
        s_b = DutySchedule.objects.create(
            guard=self.guard2,
            client=self.client_b,
            site=self.site_b,
            duty_date=date(2026, 12, 14),
            start_time=time(8, 0),
            end_time=time(12, 0),
        )

        # Admin sees by-guard, by-client, by-site
        self.client.force_authenticate(user=self.admin)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-guard/{self.guard1.id}/').data['data']['count'], 1)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-client/{self.client_b.id}/').data['data']['count'], 1)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-site/{self.site_a.id}/').data['data']['count'], 1)

        # Guard1 sees own, blocked from Guard2 & Client endpoints
        self.client.force_authenticate(user=self.guard1_user)
        guard_list = self.client.get('/api/v1/schedules/')
        self.assertEqual(guard_list.data['data']['count'], 1)
        self.assertEqual(guard_list.data['data']['results'][0]['id'], s_a.id)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-guard/{self.guard2.id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-client/{self.client_a.id}/').status_code, status.HTTP_403_FORBIDDEN)

        # Client A sees only Client A's site schedules; blocked from Client B
        self.client.force_authenticate(user=self.client_a_user)
        client_list = self.client.get('/api/v1/schedules/')
        self.assertEqual(client_list.data['data']['count'], 1)
        self.assertEqual(client_list.data['data']['results'][0]['id'], s_a.id)
        self.assertEqual(self.client.get(f'/api/v1/schedules/{s_b.id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-client/{self.client_b.id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get(f'/api/v1/schedules/by-site/{self.site_b.id}/').status_code, status.HTTP_403_FORBIDDEN)
