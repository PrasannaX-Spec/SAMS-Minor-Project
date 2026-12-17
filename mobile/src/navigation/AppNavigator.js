import React, { useRef } from 'react';
import { DeviceEventEmitter, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/UIComponents';
import { RealtimeAlertBanner } from '../components/RealtimeAlertBanner';

// Screens
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import DutyManagementScreen from '../screens/DutyManagementScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import EmergencyAlertScreen from '../screens/EmergencyAlertScreen';
import IncidentReportScreen from '../screens/IncidentReportScreen';
import RequestManagementScreen from '../screens/RequestManagementScreen';
import NotificationScreen from '../screens/NotificationScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabBackButton = ({ navigation }) => (
  <TouchableOpacity
    onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
    style={{ marginLeft: 14, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#f3f4f6' }}
  >
    <Text style={{ fontSize: 13, fontWeight: '700', color: '#14532d' }}>← Back</Text>
  </TouchableOpacity>
);

const HeaderRefreshButton = () => (
  <TouchableOpacity
    onPress={() => DeviceEventEmitter.emit('SAMS_REFRESH')}
    style={{ marginRight: 14, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#ecfdf5', borderWidth: 1, borderColor: '#bbf7d0' }}
  >
    <Text style={{ fontSize: 13, fontWeight: '700', color: '#14532d' }}>↻ Refresh</Text>
  </TouchableOpacity>
);

const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ navigation, route }) => ({
        headerStyle: { backgroundColor: '#ffffff', elevation: 0, shadowOpacity: 0, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
        headerTitleStyle: { fontWeight: '800', color: '#111827', fontSize: 17 },
        headerLeft: route.name !== 'Home' ? () => <TabBackButton navigation={navigation} /> : undefined,
        headerRight: () => <HeaderRefreshButton />,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e5e7eb',
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#14532d',
        tabBarInactiveTintColor: '#6b7280',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      })}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{
          title: 'Home',
          headerTitle: 'Guard Command',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>🛡️</Text>,
        }}
      />
      <Tab.Screen
        name="Duties"
        component={DutyManagementScreen}
        options={{
          title: 'Duties',
          headerTitle: 'Assigned Duties',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>📅</Text>,
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          title: 'Attendance',
          headerTitle: 'GPS Attendance',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>⏱️</Text>,
        }}
      />
      <Tab.Screen
        name="Emergency"
        component={EmergencyAlertScreen}
        options={{
          title: 'Emergency',
          headerTitle: 'Emergency Alerts',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>🚨</Text>,
        }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationScreen}
        options={{
          title: 'Alerts',
          headerTitle: 'Agency Notifications',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>🔔</Text>,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          headerTitle: 'Guard Profile & Sign Out',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>👤</Text>,
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();
  const navRef = useRef(null);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#f4f6f8', justifyContent: 'center' }}>
        <LoadingSpinner message="Verifying guard session..." />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {isAuthenticated && (
        <RealtimeAlertBanner
          onPressToast={() => {
            if (navRef.current?.isReady()) {
              navRef.current.navigate('MainTabs', { screen: 'Notifications' });
            }
          }}
        />
      )}
      <NavigationContainer ref={navRef}>
        <Stack.Navigator
          screenOptions={({ navigation }) => ({
            headerStyle: { backgroundColor: '#ffffff' },
            headerTitleStyle: { fontWeight: '800', color: '#0f172a' },
            headerBackTitleVisible: false,
            headerRight: () => <HeaderRefreshButton />,
            headerLeft: navigation.canGoBack()
              ? () => (
                  <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={{ marginRight: 10, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#f3f4f6' }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#14532d' }}>← Back</Text>
                  </TouchableOpacity>
                )
              : undefined,
          })}
        >
        {!isAuthenticated ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="MainTabs"
              component={TabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Incidents"
              component={IncidentReportScreen}
              options={{ title: 'File Incident Report' }}
            />
            <Stack.Screen
              name="Requests"
              component={RequestManagementScreen}
              options={{ title: 'Submit Service Request' }}
            />
            <Stack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{ title: 'Guard Officer Profile' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
    </View>
  );
};
