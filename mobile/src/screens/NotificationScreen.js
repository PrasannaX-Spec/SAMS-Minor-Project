import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { notificationService } from '../services/notificationService';
import { Card, LoadingSpinner, EmptyState, CustomButton } from '../components/UIComponents';
import { formatDateTime } from '../utils/formatters';

const NotificationScreen = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.getMyNotifications();
      setNotifications(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const sub = DeviceEventEmitter.addListener('SAMS_REFRESH', onRefresh);
    return () => sub.remove();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const handleMarkRead = async (item) => {
    if (item.is_read) return;
    try {
      await notificationService.markAsRead(item.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Checking notifications..." />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const renderItem = ({ item }) => {
    const isUnread = !item.is_read;
    return (
      <TouchableOpacity
        style={[styles.notifCard, isUnread && styles.unreadNotif]}
        onPress={() => handleMarkRead(item)}
        activeOpacity={0.7}
      >
        <View style={styles.notifHeader}>
          <Text style={styles.notifType}>
            {item.notification_type === 'EMERGENCY_ALERT' ? '🚨 EMERGENCY DIRECTIVE' : '🛡️ AGENCY NOTICE'}
          </Text>
          <Text style={styles.notifTime}>{formatDateTime(item.created_at)}</Text>
        </View>

        <Text style={styles.notifTitle}>{item.title}</Text>
        <Text style={styles.notifMessage}>{item.message}</Text>

        {isUnread && (
          <View style={styles.unreadIndicator}>
            <Text style={styles.unreadText}>• Unread</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {unreadCount > 0 && (
        <View style={styles.topBar}>
          <Text style={styles.unreadCountText}>{unreadCount} unread message(s)</Text>
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markAllReadText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState
            title="All caught up"
            message="No administrative notifications or alert responses right now."
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ecfdf5',
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
  },
  unreadCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#14532d',
  },
  markAllReadText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#14532d',
  },
  listContent: {
    padding: 16,
  },
  notifCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  unreadNotif: {
    borderLeftWidth: 4,
    borderLeftColor: '#14532d',
    backgroundColor: '#f0fdf4',
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  notifType: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
  },
  notifTime: {
    fontSize: 11,
    color: '#94a3b8',
  },
  notifTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  notifMessage: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  unreadIndicator: {
    marginTop: 8,
  },
  unreadText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563eb',
  },
});

export default NotificationScreen;
