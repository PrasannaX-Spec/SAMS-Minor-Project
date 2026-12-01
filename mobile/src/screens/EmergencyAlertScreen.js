import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Alert,
  Platform,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { emergencyService } from '../services/emergencyService';
import { dutyService } from '../services/dutyService';
import { useLocation } from '../hooks/useLocation';
import { Card, StatusBadge, CustomButton, LoadingSpinner } from '../components/UIComponents';
import { formatDateTime } from '../utils/formatters';

const EmergencyAlertScreen = ({ route }) => {
  const activeDutyFromRoute = route?.params?.activeDuty || null;
  const [activeDuty, setActiveDuty] = useState(activeDutyFromRoute);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [note, setNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const { getCurrentLocation } = useLocation();

  const fetchAlerts = async () => {
    try {
      if (!activeDuty) {
        const today = new Date().toISOString().split('T')[0];
        const duties = await dutyService.getMyDuties({ duty_date: today });
        const list = Array.isArray(duties) ? duties : duties.results || [];
        const scheduled = list.find((d) => d.status === 'SCHEDULED');
        if (scheduled) setActiveDuty(scheduled);
      }

      const data = await emergencyService.getMyAlerts();
      setAlerts(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error loading alerts:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  const showMessage = (title, message) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const dispatchEmergency = async () => {
    setSubmitting(true);
    setStatusMsg('Acquiring distress GPS coordinates...');
    try {
      let coords = null;
      try {
        coords = await getCurrentLocation();
      } catch (locErr) {
        showMessage(
          'GPS Required',
          locErr.message || 'Location permission and GPS are required to verify your duty geofence.'
        );
        setStatusMsg('');
        setSubmitting(false);
        return;
      }

      setStatusMsg('Transmitting distress signal to Agency Command...');

      const result = await emergencyService.triggerEmergencyAlert({
        duty_schedule_id: activeDuty?.id || null,
        site_id: activeDuty?.site?.id || activeDuty?.site || null,
        latitude: coords?.latitude || null,
        longitude: coords?.longitude || null,
        description: note.trim() || 'EMERGENCY DISTRESS TRIGGERED BY GUARD',
      });

      setStatusMsg('');
      setNote('');
      showMessage(
        '🚨 Alert Dispatched',
        `Emergency alert #${result.id} is now PENDING response from Agency Command. Stay safe and monitor directives below.`
      );
      fetchAlerts();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const errorText = apiErrors && typeof apiErrors === 'object'
        ? Object.entries(apiErrors)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join('\n')
        : null;
      const detail = errorText || err.response?.data?.detail || err.response?.data?.message || err.message;
      showMessage('Transmission Error', detail || 'Failed to dispatch emergency alert.');
      setStatusMsg('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTriggerEmergency = async () => {
    const confirmMsg =
      'Are you sure you want to broadcast an urgent distress alert to agency dispatch and the site client?';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`🚨 TRIGGER EMERGENCY ALERT\n\n${confirmMsg}`)) {
        await dispatchEmergency();
      }
      return;
    }

    Alert.alert('🚨 TRIGGER EMERGENCY ALERT', confirmMsg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'BROADCAST EMERGENCY',
        style: 'destructive',
        onPress: dispatchEmergency,
      },
    ]);
  };

  if (loading) {
    return <LoadingSpinner message="Connecting to emergency response channel..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ONE Prominent Emergency Distress Action Card */}
      <View style={styles.emergencyCard}>
        <Text style={styles.emergencyTitle}>EMERGENCY DISTRESS</Text>
        <Text style={styles.emergencySubtitle}>
          Immediate distress signal broadcast to Security Dispatch & Client Portal
        </Text>

        <TextInput
          style={styles.noteInput}
          placeholder="Brief distress note (optional, e.g. intruder at gate 3)..."
          placeholderTextColor="#94a3b8"
          value={note}
          onChangeText={setNote}
          multiline
        />

        {statusMsg ? <Text style={styles.statusProgressText}>🛰️ {statusMsg}</Text> : null}

        <TouchableOpacity
          style={[styles.bigEmergencyButton, submitting && { opacity: 0.6 }]}
          onPress={handleTriggerEmergency}
          disabled={submitting}
          activeOpacity={0.8}
        >
          <Text style={styles.bigButtonIcon}>🚨</Text>
          <Text style={styles.bigButtonText}>
            {submitting ? 'DISPATCHING...' : 'TRIGGER EMERGENCY ALERT'}
          </Text>
        </TouchableOpacity>

        {activeDuty && (
          <Text style={styles.dutyContext}>
            Current site: {activeDuty.site_name || activeDuty.site?.name || `Site #${activeDuty.site}`}
          </Text>
        )}
      </View>

      {/* Submitted Alerts and Admin Responses */}
      <Text style={styles.sectionTitle}>My Emergency History & Directives</Text>
      {alerts.length === 0 ? (
        <Card style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 13, color: '#64748b' }}>No emergency distress signals on record.</Text>
        </Card>
      ) : (
        alerts.map((item) => (
          <Card key={item.id} style={styles.alertCard}>
            <View style={styles.alertHeader}>
              <Text style={styles.alertTime}>{formatDateTime(item.created_at || item.timestamp)}</Text>
              <StatusBadge status={item.status} />
            </View>

            <Text style={styles.alertSite}>
              Site: {item.site_name || item.site?.name || 'On-Duty Location'}
            </Text>

            <Text style={styles.alertNote}>Note: {item.description || 'Emergency Triggered'}</Text>

            {/* Admin Response Directive */}
            {item.admin_response ? (
              <View style={styles.responseContainer}>
                <Text style={styles.responseHeader}>🛡️ AGENCY DISPATCH DIRECTIVE:</Text>
                <Text style={styles.responseText}>{item.admin_response}</Text>
              </View>
            ) : (
              <View style={styles.pendingContainer}>
                <Text style={styles.pendingText}>⏳ Awaiting Agency Response / Dispatching Team</Text>
              </View>
            )}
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
  emergencyCard: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  emergencyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ef4444',
    letterSpacing: 1,
  },
  emergencySubtitle: {
    fontSize: 12,
    color: '#cbd5e1',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  noteInput: {
    width: '100%',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 12,
    color: '#ffffff',
    fontSize: 13,
    minHeight: 50,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusProgressText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  bigEmergencyButton: {
    width: '100%',
    backgroundColor: '#dc2626',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  bigButtonIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  bigButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  dutyContext: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  alertCard: {
    marginBottom: 12,
    padding: 16,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  alertTime: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  alertSite: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  alertNote: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 10,
  },
  responseContainer: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  responseHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065f46',
    marginBottom: 2,
  },
  responseText: {
    fontSize: 13,
    color: '#047857',
    fontWeight: '600',
  },
  pendingContainer: {
    backgroundColor: '#fffbeb',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
  },
  pendingText: {
    fontSize: 11,
    color: '#b45309',
    fontWeight: '600',
  },
});

export default EmergencyAlertScreen;
