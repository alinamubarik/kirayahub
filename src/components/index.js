import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, statusColor, statusEmoji } from '../utils/theme';

export const StatusBadge = ({ status, size = 'sm' }) => {
  const { bg, text } = statusColor(status);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: text, fontSize: size === 'sm' ? 11 : 13 }]}>
        {statusEmoji(status)} {status}
      </Text>
    </View>
  );
};

export const Card = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const SectionTitle = ({ title, action, onAction }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action && (
      <TouchableOpacity onPress={onAction}>
        <Text style={styles.sectionAction}>{action}</Text>
      </TouchableOpacity>
    )}
  </View>
);

export const StatCard = ({ label, value, sub, green, danger, warning, style }) => {
  const bg = green ? COLORS.primary : COLORS.white;
  const valColor = green ? COLORS.white : danger ? COLORS.danger : warning ? COLORS.warning : COLORS.text;
  const labelColor = green ? 'rgba(255,255,255,0.75)' : COLORS.textMuted;
  const subColor = green ? 'rgba(255,255,255,0.85)' : danger ? COLORS.danger : warning ? COLORS.warning : COLORS.primary;
  return (
    <View style={[styles.statCard, { backgroundColor: bg, borderColor: green ? COLORS.primaryDark : COLORS.border }, style]}>
      <Text style={[styles.statLabel, { color: labelColor }]}>{label}</Text>
      <Text style={[styles.statValue, { color: valColor }]}>{value}</Text>
      {sub ? <Text style={[styles.statSub, { color: subColor }]}>{sub}</Text> : null}
    </View>
  );
};

export const PrimaryButton = ({ title, onPress, icon, style, disabled }) => (
  <TouchableOpacity
    style={[styles.primaryBtn, style, disabled && { opacity: 0.5 }]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.8}
  >
    <Text style={styles.primaryBtnText}>{icon ? `${icon}  ` : ''}{title}</Text>
  </TouchableOpacity>
);

export const OutlineButton = ({ title, onPress, style, color }) => (
  <TouchableOpacity
    style={[styles.outlineBtn, style, color && { borderColor: color }]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.outlineBtnText, color && { color }]}>{title}</Text>
  </TouchableOpacity>
);

export const LoadingView = () => (
  <View style={styles.loadingView}>
    <ActivityIndicator size="large" color={COLORS.primary} />
    <Text style={styles.loadingText}>Loading…</Text>
  </View>
);

export const EmptyView = ({ message }) => (
  <View style={styles.emptyView}>
    <Text style={styles.emptyText}>{message || 'No records found.'}</Text>
  </View>
);

export const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontWeight: '500',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: COLORS.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  sectionAction: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    borderWidth: 0.5,
  },
  statLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '600',
  },
  statSub: {
    fontSize: 11,
    marginTop: 3,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginVertical: 4,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  outlineBtnText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '500',
  },
  loadingView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  emptyView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  divider: {
    height: 0.5,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
});
