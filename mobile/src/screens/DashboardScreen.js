import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { dutyService } from '../services/dutyService';
import { attendanceService } from '../services/attendanceService';
import { Card, StatusBadge, CustomButton, LoadingSpinner } from '../components/UIComponents';
import { formatDate, formatTime } from '../utils/formatters';

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeDuty, setActiveDuty] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);

  const loadDashboardData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [dutiesRes, attendanceRes] = await Promise.allSettled([
        dutyService.getMyDuties({ duty_date: today }),
        attendanceService.getMyHistory({ date: today }),
      ]);

      const duties = dutiesRes.status === 'fulfilled' ? (dutiesRes.value.results || dutiesRes.value) : [];
      const attendance = attendanceRes.status === 'fulfilled' ? (attendanceRes.value.results || attendanceRes.value) : [];

      let selectedDuty = null;
      if (Array.isArray(duties) && duties.length > 0) {
        selectedDuty =
          duties.find((d) => d.status === 'SCHEDULED') ||
          duties.find((d) => d.status !== 'CANCELLED') ||
          duties[0];
        setActiveDuty(selectedDuty);
      } else {
        setActiveDuty(null);
      }

      if (Array.isArray(attendance) && attendance.length > 0 && selectedDuty) {
        const matchingAtt = attendance.find(
          (a) => (a.schedule?.id || a.schedule) === selectedDuty.id
        );
        setTodayAttendance(matchingAtt || null);
      } else {
        setTodayAttendance(null);
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  if (loading) {
    return <LoadingSpinner message="Checking today's duty assignment..." />;
  }

  const guardName = user?.full_name || (user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : null) || user?.username || 'Officer';
  const guardIdLabel = user?.username || 'SEC-OFFICER';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Officer Welcome Card */}
      <View style={styles.officerCard}>
        <View style={styles.officerRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>👮</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.officerName}>{guardName}</Text>
            <Text style={styles.officerBadge}>ID: {guardIdLabel}</Text>
            <View style={{ marginTop: 4 }}>
              <StatusBadge status={todayAttendance ? todayAttendance.status : 'OFF DUTY'} />
            </View>
          </View>
        </View>
      </View>

      {/* ONE Prominent Emergency Alert Shortcut Banner */}
      <TouchableOpacity
        style={styles.emergencyShortcut}
        onPress={() => navigation.navigate('Emergency', { activeDuty })}
        activeOpacity={0.85}
      >
        <Text style={styles.emergencyIcon}>🚨</Text>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.emergencyTitle}>EMERGENCY ALERT</Text>
          <Text style={styles.emergencySubtitle}>Tap for immediate distress dispatch</Text>
        </View>
        <Text style={styles.emergencyArrow}>➔</Text>
      </TouchableOpacity>

      {/* Current Duty Assignment Card */}
      <Text style={styles.sectionTitle}>Today's Duty Assignment</Text>
      {activeDuty ? (
        <Card style={styles.dutyCard}>
          <View style={styles.dutyHeader}>
            <Text style={styles.dutySite}>{activeDuty.site_name || activeDuty.site?.site_name || activeDuty.site?.name || `Site #${activeDuty.site}`}</Text>
            <StatusBadge status={activeDuty.status} />
          </View>

          <Text style={styles.dutyAddress}>{activeDuty.site_address || activeDuty.site?.address || 'Site Address on file'}</Text>

          <View style={styles.dutyMetaRow}>
            <View style={styles.dutyMetaItem}>
              <Text style={styles.metaLabel}>Date</Text>
              <Text style={styles.metaValue}>{formatDate(activeDuty.duty_date)}</Text>
            </View>
            <View style={styles.dutyMetaItem}>
              <Text style={styles.metaLabel}>Shift Window</Text>
              <Text style={styles.metaValue}>
                {formatTime(activeDuty.start_time || activeDuty.scheduled_start_time)} - {formatTime(activeDuty.end_time || activeDuty.scheduled_end_time)}
              </Text>
            </View>
          </View>

          {/* Quick attendance action shortcut */}
          <CustomButton
            title={todayAttendance?.check_out_time ? 'Attendance Completed' : todayAttendance ? 'Check Out of Shift' : 'GPS Attendance Check-In'}
            variant={todayAttendance?.check_out_time ? 'secondary' : todayAttendance ? 'danger' : 'success'}
            disabled={!!todayAttendance?.check_out_time}
            onPress={() => navigation.navigate('Attendance', { duty: activeDuty })}
            style={{ marginTop: 14 }}
          />
        </Card>
      ) : (
        <Card style={styles.noDutyCard}>
          <Text style={{ fontSize: 32, marginBottom: 8 }}>🏖️</Text>
          <Text style={styles.noDutyTitle}>No Duty Scheduled Today</Text>
          <Text style={styles.noDutySubtitle}>Check your duty roster for upcoming scheduled shifts.</Text>
          <CustomButton
            title="View Full Schedule Roster"
            variant="outline"
            onPress={() => navigation.navigate('Duties')}
            style={{ marginTop: 12 }}
          />
        </Card>
      )}

      {/* Quick Actions Grid */}
      <Text style={styles.sectionTitle}>Quick Reporting</Text>
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => navigation.navigate('Incidents', { activeDuty })}
        >
          <Text style={styles.tileIcon}>⚠️</Text>
          <Text style={styles.tileTitle}>File Incident</Text>
          <Text style={styles.tileSub}>Report safety / breach</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => navigation.navigate('Requests', { activeDuty })}
        >
          <Text style={styles.tileIcon}>📝</Text>
          <Text style={styles.tileTitle}>Send Request</Text>
          <Text style={styles.tileSub}>Equipment or assistance</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => navigation.navigate('Attendance')}
        >
          <Text style={styles.tileIcon}>⏱️</Text>
          <Text style={styles.tileTitle}>Attendance</Text>
          <Text style={styles.tileSub}>History & check-in</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionTile}
          onPress={() => navigation.navigate('Notifications')}
        >
          <Text style={styles.tileIcon}>🔔</Text>
          <Text style={styles.tileTitle}>Notifications</Text>
          <Text style={styles.tileSub}>Agency directives</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 18,
  },
  officerCard: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  officerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 26,
  },
  officerName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#ffffff',
  },
  officerBadge: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
    fontWeight: '600',
  },
  emergencyShortcut: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  emergencyIcon: {
    fontSize: 30,
  },
  emergencyTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  emergencySubtitle: {
    color: '#fecaca',
    fontSize: 12,
  },
  emergencyArrow: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
    marginTop: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dutyCard: {
    padding: 18,
    marginBottom: 20,
  },
  dutyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dutySite: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    flex: 1,
    marginRight: 8,
  },
  dutyAddress: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 14,
  },
  dutyMetaRow: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
  },
  dutyMetaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 2,
  },
  noDutyCard: {
    alignItems: 'center',
    padding: 24,
    marginBottom: 20,
  },
  noDutyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  noDutySubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionTile: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    width: '48%',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tileIcon: {
    fontSize: 26,
    marginBottom: 8,
  },
  tileTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  tileSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
});

export default DashboardScreen;
