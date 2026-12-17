import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { attendanceService } from '../services/attendanceService';
import { dutyService } from '../services/dutyService';
import { useLocation } from '../hooks/useLocation';
import { Card, StatusBadge, CustomButton, LoadingSpinner } from '../components/UIComponents';
import { formatDate, formatDateTime, formatDuration } from '../utils/formatters';

const showMessage = (title, message) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const AttendanceScreen = ({ route }) => {
  const dutyFromRoute = route?.params?.duty || null;
  const [activeDuty, setActiveDuty] = useState(dutyFromRoute);
  const [currentAttendance, setCurrentAttendance] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { getCurrentLocation, error: locationError } = useLocation();

  const loadAttendanceState = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      // If duty wasn't passed via route params, fetch today's active SCHEDULED duty
      if (!activeDuty) {
        const dutiesData = await dutyService.getMyDuties({ duty_date: today });
        const list = Array.isArray(dutiesData) ? dutiesData : dutiesData.results || [];
        const duty =
          list.find((d) => d.status === 'SCHEDULED') ||
          list.find((d) => d.status !== 'CANCELLED') ||
          list[0];
        if (duty) setActiveDuty(duty);
      }

      // Fetch attendance history
      const historyData = await attendanceService.getMyHistory();
      const records = Array.isArray(historyData) ? historyData : historyData.results || [];
      setHistory(records);

      // Check if there is an active check-in today without check-out
      const todayRecord = records.find((r) => !r.check_out_time);
      setCurrentAttendance(todayRecord || null);
    } catch (err) {
      console.error('Error loading attendance:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAttendanceState();
    const sub = DeviceEventEmitter.addListener('SAMS_REFRESH', onRefresh);
    return () => sub.remove();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadAttendanceState();
  };

  const handleCheckIn = async () => {
    if (!activeDuty) {
      showMessage('No Scheduled Duty', 'You do not have an active duty assigned to check in for.');
      return;
    }

    if (activeDuty.status === 'CANCELLED') {
      showMessage('Duty Cancelled', 'This duty has been cancelled by agency administration. Check-in is disabled.');
      return;
    }

    setErrorMsg('');
    setLocationStatus('Acquiring high-accuracy GPS coordinates...');
    setSubmitting(true);

    try {
      const location = await getCurrentLocation();
      setLocationStatus(`GPS Locked (${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}). Validating site geofence...`);

      const result = await attendanceService.checkIn({
        duty_schedule_id: activeDuty.id,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      setLocationStatus('');
      setCurrentAttendance(result);
      showMessage(
        'Check-In Successful',
        `Backend validated your presence inside the site geofence. Status: ${result.status}`
      );
      loadAttendanceState();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const errorText = apiErrors && typeof apiErrors === 'object'
        ? Object.entries(apiErrors)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join('\n')
        : null;
      const detail = errorText || err.response?.data?.detail || err.response?.data?.message || err.message;
      setErrorMsg(detail || 'Check-in validation failed.');
      showMessage('Check-In Rejected', detail || 'You may be outside the site geofence radius or GPS is inaccurate.');
      setLocationStatus('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    if (!currentAttendance) {
      showMessage('No Active Check-In', 'You must have an active check-in record to check out.');
      return;
    }

    setErrorMsg('');
    setLocationStatus('Acquiring GPS coordinates for check-out verification...');
    setSubmitting(true);

    try {
      const location = await getCurrentLocation();
      setLocationStatus('Verifying geofence coordinates...');

      const result = await attendanceService.checkOut({
        duty_schedule_id: currentAttendance.schedule?.id || currentAttendance.schedule || activeDuty?.id,
        attendance_id: currentAttendance.id,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      setLocationStatus('');
      setCurrentAttendance(null);
      showMessage(
        'Check-Out Recorded',
        `Duty completed. Recorded working duration: ${result.working_duration || 'Saved'}`
      );
      loadAttendanceState();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const errorText = apiErrors && typeof apiErrors === 'object'
        ? Object.entries(apiErrors)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join('\n')
        : null;
      const detail = errorText || err.response?.data?.detail || err.response?.data?.message || err.message;
      setErrorMsg(detail || 'Check-out validation failed.');
      showMessage('Check-Out Rejected', detail || 'GPS verification failed for site geofence.');
      setLocationStatus('');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Checking attendance registry & geofence..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Active Duty Status Card */}
      <Card style={styles.dutyCard}>
        <Text style={styles.cardHeaderTitle}>Shift Verification</Text>
        {activeDuty ? (
          <>
            <Text style={styles.siteName}>{activeDuty.site_name || activeDuty.site?.site_name || activeDuty.site?.name || `Site #${activeDuty.site}`}</Text>
            <Text style={styles.shiftDetails}>
              Shift: {formatDate(activeDuty.duty_date)} ({(activeDuty.start_time || activeDuty.scheduled_start_time)?.slice(0, 5)} - {(activeDuty.end_time || activeDuty.scheduled_end_time)?.slice(0, 5)})
            </Text>
          </>
        ) : (
          <Text style={styles.shiftDetails}>No specific active duty assigned for today.</Text>
        )}

        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Current Attendance State:</Text>
          <StatusBadge status={currentAttendance ? currentAttendance.status : 'NOT CHECKED IN'} />
        </View>

        {currentAttendance && (
          <View style={styles.activeCheckInBox}>
            <Text style={styles.activeTimeText}>
              Checked in at: {formatDateTime(currentAttendance.check_in_time)}
            </Text>
            {currentAttendance.check_in_latitude ? (
              <Text style={styles.gpsVerifiedText}>✓ Verified within authorized site geofence</Text>
            ) : null}
          </View>
        )}

        {locationStatus ? (
          <View style={styles.locationProgressBox}>
            <Text style={styles.locationProgressText}>🛰️ {locationStatus}</Text>
          </View>
        ) : null}

        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
          </View>
        ) : null}

        {/* Check-In / Check-Out Buttons */}
        {!currentAttendance ? (
          <CustomButton
            title="📍 Verify GPS & Check-In"
            variant="success"
            onPress={handleCheckIn}
            loading={submitting}
            disabled={!activeDuty || activeDuty.status === 'CANCELLED'}
            style={styles.actionBtn}
          />
        ) : (
          <CustomButton
            title="🏁 Verify GPS & Check-Out"
            variant="danger"
            onPress={handleCheckOut}
            loading={submitting}
            style={styles.actionBtn}
          />
        )}
      </Card>

      {/* Attendance History Section */}
      <Text style={styles.sectionTitle}>My Attendance History</Text>
      {history.length === 0 ? (
        <Card style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 13, color: '#64748b' }}>No past attendance records on file.</Text>
        </Card>
      ) : (
        history.map((record) => (
          <Card key={record.id} style={styles.historyCard}>
            <View style={styles.historyHeader}>
              <Text style={styles.historyDate}>{formatDate(record.schedule?.duty_date || record.created_at)}</Text>
              <StatusBadge status={record.status} />
            </View>

            <Text style={styles.historySite}>
              {record.site_name || record.schedule?.site?.name || `Site Record #${record.id}`}
            </Text>

            <View style={styles.timeRow}>
              <Text style={styles.timeLabel}>In: {formatDateTime(record.check_in_time)}</Text>
              <Text style={styles.timeLabel}>
                Out: {record.check_out_time ? formatDateTime(record.check_out_time) : 'Active'}
              </Text>
            </View>

            {record.working_duration ? (
              <Text style={styles.durationText}>Total Duration: {formatDuration(record.working_duration)}</Text>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
  },
  dutyCard: {
    padding: 18,
    marginBottom: 20,
  },
  cardHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  siteName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 4,
  },
  shiftDetails: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  activeCheckInBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginVertical: 10,
  },
  activeTimeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065f46',
  },
  gpsVerifiedText: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
  },
  locationProgressBox: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginVertical: 8,
  },
  locationProgressText: {
    fontSize: 12,
    color: '#1e40af',
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginVertical: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#991b1b',
    fontWeight: '600',
  },
  actionBtn: {
    marginTop: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
    marginTop: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  historyCard: {
    marginBottom: 10,
    padding: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  historySite: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    marginBottom: 6,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#14532d',
    marginTop: 6,
  },
});

export default AttendanceScreen;
