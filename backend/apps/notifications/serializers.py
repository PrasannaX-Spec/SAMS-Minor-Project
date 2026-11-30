from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Read serializer for persistent user notifications."""

    recipient_username = serializers.CharField(source='recipient.username', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id',
            'recipient',
            'recipient_username',
            'title',
            'message',
            'notification_type',
            'related_object_type',
            'related_object_id',
            'is_read',
            'created_at',
        ]
        read_only_fields = fields
