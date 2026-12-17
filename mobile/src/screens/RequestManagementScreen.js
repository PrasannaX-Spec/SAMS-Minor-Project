import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Alert,
  Platform,
  RefreshControl,
  DeviceEventEmitter,
} from 'react-native';
import { requestService } from '../services/requestService';
import { dutyService } from '../services/dutyService';
import { useLocation } from '../hooks/useLocation';
import { Card, StatusBadge, CustomButton, LoadingSpinner } from '../components/UIComponents';
import { formatDateTime } from '../utils/formatters';

const showMessage = (title, message) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
};

const RequestManagementScreen = ({ route }) => {
  const activeDutyFromRoute = route?.params?.activeDuty || null;
  const [activeDuty, setActiveDuty] = useState(activeDutyFromRoute);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { getCurrentLocation } = useLocation();

  // Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const fetchRequests = async () => {
    try {
      if (!activeDuty) {
        const today = new Date().toISOString().split('T')[0];
        const duties = await dutyService.getMyDuties({ duty_date: today });
        const list = Array.isArray(duties) ? duties : duties.results || [];
        const scheduled = list.find((d) => d.status === 'SCHEDULED');
        if (scheduled) setActiveDuty(scheduled);
      }

      const data = await requestService.getMyRequests();
      setRequests(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error fetching requests:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    const sub = DeviceEventEmitter.addListener('SAMS_REFRESH', onRefresh);
    return () => sub.remove();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRequests();
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      showMessage('Incomplete Form', 'Please enter a request title and description.');
      return;
    }

    setSubmitting(true);
    try {
      let coords;
      try {
        coords = await getCurrentLocation();
      } catch (locErr) {
        showMessage(
          'GPS Required',
          locErr.message || 'Location permission and GPS are required to verify your duty geofence.'
        );
        return;
      }

      await requestService.submitRequest({
        title: title.trim(),
        description: description.trim(),
        site_id: activeDuty?.site?.id || activeDuty?.site || null,
        duty_schedule_id: activeDuty?.id || null,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });

      setTitle('');
      setDescription('');
      showMessage('Request Submitted', 'Your service / equipment request has been forwarded to administration.');
      fetchRequests();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const errorText = apiErrors && typeof apiErrors === 'object'
        ? Object.entries(apiErrors)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
            .join('\n')
        : null;
      const detail = errorText || err.response?.data?.detail || err.response?.data?.message || err.message;
      showMessage('Submission Error', detail || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading request logs..." />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Request Form */}
      <Card style={styles.formCard}>
        <Text style={styles.cardTitle}>Submit Service / Equipment Request</Text>
        <Text style={styles.cardSubtitle}>
          Request gear replacement, duty shift assistance, or facility amenities.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Request Subject *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Need replacement flashlight / battery pack"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Request Details *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Provide context and urgency for your request..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
          />
        </View>

        <CustomButton
          title="Submit Request"
          variant="primary"
          onPress={handleSubmit}
          loading={submitting}
        />
      </Card>

      {/* History */}
      <Text style={styles.sectionTitle}>My Requests & Admin Responses</Text>
      {requests.length === 0 ? (
        <Card style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 13, color: '#64748b' }}>No requests submitted.</Text>
        </Card>
      ) : (
        requests.map((item) => (
          <Card key={item.id} style={styles.requestItem}>
            <View style={styles.requestHeader}>
              <Text style={styles.requestTitle}>{item.title}</Text>
              <StatusBadge status={item.status} />
            </View>

            <Text style={styles.timestamp}>{formatDateTime(item.created_at)}</Text>
            <Text style={styles.descText}>{item.description}</Text>

            {item.admin_response ? (
              <View style={styles.responseBox}>
                <Text style={styles.responseHeader}>🛡️ AGENCY RESPONSE:</Text>
                <Text style={styles.responseText}>{item.admin_response}</Text>
              </View>
            ) : (
              <View style={styles.pendingBox}>
                <Text style={styles.pendingText}>⏳ Pending administrative review</Text>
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
  formCard: {
    padding: 18,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 14,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  requestItem: {
    marginBottom: 10,
    padding: 14,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  requestTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
    marginRight: 8,
  },
  timestamp: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
  },
  descText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 10,
  },
  responseBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  responseHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065f46',
    marginBottom: 2,
  },
  responseText: {
    fontSize: 13,
    color: '#047857',
    fontWeight: '600',
  },
  pendingBox: {
    backgroundColor: '#fffbeb',
    borderRadius: 6,
    padding: 8,
  },
  pendingText: {
    fontSize: 11,
    color: '#b45309',
  },
});

export default RequestManagementScreen;
