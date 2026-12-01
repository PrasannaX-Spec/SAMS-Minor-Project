import React from 'react';
import { View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { Card, CustomButton } from '../components/UIComponents';

const ProfileScreen = () => {
  const { user, logout } = useAuth();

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

  const fullName = user?.full_name || (user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : null) || user?.username || 'Guard Officer';

  return (
    <View style={styles.container}>
      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>👮</Text>
        </View>
        <Text style={styles.nameText}>{fullName}</Text>
        <Text style={styles.badgeText}>ID: {user?.username || '-'}</Text>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Username</Text>
          <Text style={styles.infoVal}>{user?.username || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoVal}>{user?.email || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Contact Phone</Text>
          <Text style={styles.infoVal}>{user?.phone_number || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Role</Text>
          <Text style={styles.infoVal}>{user?.role || 'GUARD'}</Text>
        </View>
      </Card>

      <CustomButton
        title="Sign Out of App"
        variant="danger"
        onPress={handleLogout}
        style={{ marginTop: 20 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
    backgroundColor: '#0f172a',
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
    color: '#2563eb',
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
