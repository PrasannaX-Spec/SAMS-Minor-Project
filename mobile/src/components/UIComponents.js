import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { getStatusColors } from '../utils/formatters';

export const CustomButton = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
}) => {
  let buttonStyle = styles.btnPrimary;
  let textVariantStyle = styles.btnTextPrimary;

  if (variant === 'danger') {
    buttonStyle = styles.btnDanger;
    textVariantStyle = styles.btnTextDanger;
  } else if (variant === 'secondary') {
    buttonStyle = styles.btnSecondary;
    textVariantStyle = styles.btnTextSecondary;
  } else if (variant === 'success') {
    buttonStyle = styles.btnSuccess;
    textVariantStyle = styles.btnTextSuccess;
  } else if (variant === 'outline') {
    buttonStyle = styles.btnOutline;
    textVariantStyle = styles.btnTextOutline;
  }

  return (
    <TouchableOpacity
      style={[styles.btn, buttonStyle, disabled && styles.btnDisabled, style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#0f172a' : '#ffffff'} />
      ) : (
        <Text style={[styles.btnText, textVariantStyle, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

export const Card = ({ children, style, onPress }) => {
  if (onPress) {
    return (
      <TouchableOpacity style={[styles.card, style]} onPress={onPress} activeOpacity={0.9}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
};

export const StatusBadge = ({ status }) => {
  const { bg, text } = getStatusColors(status);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: text }]}>{status || 'UNKNOWN'}</Text>
    </View>
  );
};

export const Header = ({ title, subtitle, rightElement }) => {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {rightElement}
    </View>
  );
};

export const LoadingSpinner = ({ message = 'Loading...' }) => {
  return (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color="#2563eb" />
      <Text style={styles.spinnerText}>{message}</Text>
    </View>
  );
};

export const EmptyState = ({ title = 'No records found', message }) => {
  return (
    <View style={styles.emptyContainer}>
      <Text style={{ fontSize: 40, marginBottom: 8 }}>📋</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  btnPrimary: {
    backgroundColor: '#2563eb',
  },
  btnSecondary: {
    backgroundColor: '#e2e8f0',
  },
  btnDanger: {
    backgroundColor: '#ef4444',
  },
  btnSuccess: {
    backgroundColor: '#10b981',
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  btnTextPrimary: {
    color: '#ffffff',
  },
  btnTextSecondary: {
    color: '#0f172a',
  },
  btnTextDanger: {
    color: '#ffffff',
  },
  btnTextSuccess: {
    color: '#ffffff',
  },
  btnTextOutline: {
    color: '#334155',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 100,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  spinnerText: {
    marginTop: 12,
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 8,
  },
  emptyMessage: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
});
