import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  DeviceEventEmitter,
} from 'react-native';
import { dutyService } from '../services/dutyService';
import { Card, StatusBadge, LoadingSpinner, EmptyState } from '../components/UIComponents';
import { formatDate, formatTime } from '../utils/formatters';

const DutyManagementScreen = ({ navigation }) => {
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDuties = async () => {
    try {
      const data = await dutyService.getMyDuties();
      setDuties(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error fetching duties:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDuties();
    const sub = DeviceEventEmitter.addListener('SAMS_REFRESH', onRefresh);
    return () => sub.remove();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDuties();
  };

  if (loading) {
    return <LoadingSpinner message="Loading assigned duty schedule..." />;
  }

  const renderDutyItem = ({ item }) => {
    const siteName = item.site_name || item.site?.name || `Site #${item.site}`;
    const clientName = item.client_name || item.client?.company_name || `Client #${item.client}`;

    return (
      <Card style={styles.dutyCard}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.siteTitle}>{siteName}</Text>
            <Text style={styles.clientSubtitle}>{clientName}</Text>
          </View>
          <StatusBadge status={item.status} />
        </View>

        <View style={styles.metaContainer}>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Date</Text>
            <Text style={styles.metaText}>{formatDate(item.duty_date)}</Text>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaLabel}>Shift Hours</Text>
            <Text style={styles.metaText}>
              {formatTime(item.start_time || item.scheduled_start_time)} – {formatTime(item.end_time || item.scheduled_end_time)}
            </Text>
          </View>
        </View>

        {item.site_address || item.site?.address ? (
          <Text style={styles.addressText}>📍 {item.site_address || item.site.address}</Text>
        ) : null}

        {item.status === 'SCHEDULED' && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Attendance', { duty: item })}
          >
            <Text style={styles.actionButtonText}>Proceed to Check-In ➔</Text>
          </TouchableOpacity>
        )}
      </Card>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={duties}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderDutyItem}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState
            title="No Assigned Duties"
            message="You have no scheduled shifts in the system. Check back later or contact dispatch."
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  listContent: {
    padding: 16,
  },
  dutyCard: {
    marginBottom: 12,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  siteTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  clientSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  metaContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  metaBlock: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  metaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 2,
  },
  addressText: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 12,
  },
  actionButton: {
    backgroundColor: '#14532d',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default DutyManagementScreen;
