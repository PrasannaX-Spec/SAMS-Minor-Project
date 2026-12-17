import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, Platform, ScrollView, RefreshControl, DeviceEventEmitter } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Card, CustomButton } from '../components/UIComponents';

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [freshUser, setFreshUser] = useState(null);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await api.get('/auth/me/');
      if (res?.data) setFreshUser(res.data);
    } catch {
      // Keep existing cached user if offline
    } finally {
      setRefreshing(false);
    }
  };

  const activeUser = freshUser || user;

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('SAMS_REFRESH', onRefresh);
    return () => sub.remove();
  }, []);

  const handleLogout = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Are you sure you want to log out of the Guard Application?')) {
        logout();
      }
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to log out of the Guard Application?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  const fullName = activeUser?.full_name || (activeUser?.first_name ? `${activeUser.first_name} ${activeUser.last_name || ''}`.trim() : null) || activeUser?.username || 'Guard Officer';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👮</Text>
        </View>
        <Text style={styles.nameText}>{fullName}</Text>
        <Text style={styles.badgeText}>ID: {activeUser?.username || '-'}</Text>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Username</Text>
          <Text style={styles.infoVal}>{activeUser?.username || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoVal}>{activeUser?.email || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Contact Phone</Text>
          <Text style={styles.infoVal}>{activeUser?.phone_number || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Role</Text>
          <Text style={styles.infoVal}>{activeUser?.role || 'GUARD'}</Text>
        </View>
      </Card>

      <CustomButton
        title="Sign Out of App"
        variant="danger"
        onPress={handleLogout}
        style={{ marginTop: 20 }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f8',
    padding: 18,
  },
  profileCard: {
    alignItems: 'center',
    padding: 24,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#14532d',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 36,
  },
  nameText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#14532d',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    width: '100%',
    marginVertical: 18,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
});

export default ProfileScreen;
