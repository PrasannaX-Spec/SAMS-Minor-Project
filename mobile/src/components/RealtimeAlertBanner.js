import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { notificationService } from '../services/notificationService';

const playAlertTone = (isEmergency = false) => {
  try {
    if (Platform.OS !== 'web') {
      Vibration.vibrate(isEmergency ? [0, 300, 120, 300] : [0, 200]);
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = isEmergency ? [880, 660, 880] : [587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isEmergency ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.14);
    });
  } catch {
    // Browser autoplay policy may block audio before first interaction
  }
};

export const RealtimeAlertBanner = ({ onPressToast }) => {
  const [activeToast, setActiveToast] = useState(null);
  const seenIdsRef = useRef(new Set());
  const initializedRef = useRef(false);
  const timerRef = useRef(null);
  const slideAnim = useRef(new Animated.Value(-110)).current;

  const showToast = (notif) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveToast(notif);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 70,
      friction: 10,
    }).start();

    timerRef.current = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -110,
        duration: 220,
        useNativeDriver: true,
      }).start(() => setActiveToast(null));
    }, 3000);
  };

  useEffect(() => {
    let mounted = true;

    const pollNotifications = async () => {
      try {
        const data = await notificationService.getMyNotifications();
        const list = Array.isArray(data) ? data : data?.results || [];
        if (!mounted) return;

        if (!initializedRef.current) {
          list.forEach((n) => seenIdsRef.current.add(n.id));
          initializedRef.current = true;
          return;
        }

        const fresh = list.filter((n) => !seenIdsRef.current.has(n.id) && !n.is_read);
        if (fresh.length > 0) {
          fresh.forEach((n) => seenIdsRef.current.add(n.id));
          const latest = fresh[0];
          const isEmergency = latest.notification_type === 'EMERGENCY_ALERT';
          playAlertTone(isEmergency);
          showToast(latest);
        }
      } catch {
        // Ignore transient network errors while polling
      }
    };

    pollNotifications();
    const interval = setInterval(pollNotifications, 4000);
    return () => {
      mounted = false;
      clearInterval(interval);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!activeToast) return null;

  const isEmergency = activeToast.notification_type === 'EMERGENCY_ALERT';

  return (
    <Animated.View
      style={[
        styles.toastWrapper,
        { transform: [{ translateY: slideAnim }] },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.92}
        style={[styles.toastCard, isEmergency ? styles.toastEmergency : styles.toastResponse]}
        onPress={() => {
          setActiveToast(null);
          if (onPressToast) onPressToast(activeToast);
        }}
      >
        <View style={styles.toastHeader}>
          <Text style={styles.toastBadge}>
            {isEmergency ? '🚨 EMERGENCY UPDATE' : '🔔 ADMIN RESPONSE'}
          </Text>
          <Text style={styles.toastTap}>Tap to view</Text>
        </View>
        <Text style={styles.toastTitle} numberOfLines={1}>
          {activeToast.title}
        </Text>
        <Text style={styles.toastMsg} numberOfLines={2}>
          {activeToast.message}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 14 : 46,
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  toastResponse: {
    backgroundColor: '#14532d',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  toastEmergency: {
    backgroundColor: '#991b1b',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  toastHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  toastBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#dcfce7',
    letterSpacing: 0.5,
  },
  toastTap: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  toastTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  toastMsg: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
});
