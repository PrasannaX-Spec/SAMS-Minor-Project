from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import UserRole
from apps.notifications.models import Notification, NotificationType
from apps.notifications.services import create_notification

User = get_user_model()


class NotificationAPITests(APITestCase):
    def setUp(self):
        self.guard_user1 = User.objects.create_user(
            username='guard_n1',
            email='guard_n1@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.guard_user2 = User.objects.create_user(
            username='guard_n2',
            email='guard_n2@example.com',
            password='StrongPassword123!',
            role=UserRole.GUARD,
        )
        self.admin_user = User.objects.create_user(
            username='admin_n1',
            email='admin_n1@example.com',
            password='StrongPassword123!',
            role=UserRole.ADMIN,
        )
        self.n1 = create_notification(
            recipient=self.guard_user1,
            title='Alert Acknowledged',
            message='Help is on the way.',
            notification_type=NotificationType.EMERGENCY_ALERT,
            related_object_type='emergency_alert',
            related_object_id=1,
        )
        self.n2 = create_notification(
            recipient=self.guard_user2,
            title='Incident Responded',
            message='Noted.',
            notification_type=NotificationType.INCIDENT,
            related_object_type='incident',
            related_object_id=2,
        )

    def test_guard_lists_only_own_notifications(self):
        self.client.force_authenticate(user=self.guard_user1)
        res = self.client.get('/api/v1/notifications/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['data']['count'], 1)
        self.assertEqual(res.data['data']['results'][0]['id'], self.n1.id)
        self.assertFalse(res.data['data']['results'][0]['is_read'])

    def test_guard_cannot_access_or_mark_another_users_notification(self):
        self.client.force_authenticate(user=self.guard_user1)
        self.assertEqual(self.client.get(f'/api/v1/notifications/{self.n2.id}/').status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.client.patch(f'/api/v1/notifications/{self.n2.id}/read/').status_code, status.HTTP_404_NOT_FOUND)

    def test_mark_read_and_unread_count_and_mark_all_read(self):
        self.client.force_authenticate(user=self.guard_user1)
        count_res = self.client.get('/api/v1/notifications/unread-count/')
        self.assertEqual(count_res.status_code, status.HTTP_200_OK)
        self.assertEqual(count_res.data['data']['unread_count'], 1)

        read_res = self.client.patch(f'/api/v1/notifications/{self.n1.id}/read/')
        self.assertEqual(read_res.status_code, status.HTTP_200_OK)
        self.assertTrue(read_res.data['data']['is_read'])

        self.assertEqual(
            self.client.get('/api/v1/notifications/unread-count/').data['data']['unread_count'],
            0,
        )

        create_notification(
            recipient=self.guard_user1,
            title='Request Approved',
            message='Approved.',
            notification_type=NotificationType.REQUEST,
        )
        mark_all_res = self.client.post('/api/v1/notifications/mark-all-read/')
        self.assertEqual(mark_all_res.status_code, status.HTTP_200_OK)
        self.assertEqual(mark_all_res.data['data']['marked_read_count'], 1)
        self.assertEqual(Notification.objects.filter(recipient=self.guard_user1, is_read=False).count(), 0)

    def test_manual_create_and_delete_blocked(self):
        self.client.force_authenticate(user=self.admin_user)
        self.assertEqual(
            self.client.post('/api/v1/notifications/', {'title': 'x', 'message': 'y'}).status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertEqual(
            self.client.delete(f'/api/v1/notifications/{self.n1.id}/').status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
