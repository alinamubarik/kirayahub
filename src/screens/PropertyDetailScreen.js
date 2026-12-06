import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getPropertyById, getTenantByProperty, getRentByProperty, getElectricityBills, getGasBills, getExpenses } from '../database/db';
import { COLORS, formatCurrency, formatMonth, statusColor } from '../utils/theme';
import { Card, SectionTitle, StatusBadge, LoadingView } from '../components';

export default function PropertyDetailScreen({ route, navigation }) {
  const { property } = route.params;
  const [prop, setProp] = useState(property);
  const [tenant, setTenant] = useState(null);
  const [rents, setRents] = useState([]);
  const [elec, setElec] = useState([]);
  const [gas, setGas] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [p, t, r, e, g, ex] = await Promise.all([
      getPropertyById(property.property_id),
      getTenantByProperty(property.property_id),
      getRentByProperty(property.property_id),
      getElectricityBills(property.property_id),
      getGasBills(property.property_id),
      getExpenses(property.property_id),
    ]);
    setProp(p);
    setTenant(t);
    setRents(r.slice(0, 6));
    setElec(e.slice(0, 3));
    setGas(g.slice(0, 3));
    setExpenses(ex.slice(0, 3));
    setLoading(false);
  }, [property.property_id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) return <LoadingView />;

  const paidRents = rents.filter(r => r.status === 'Paid').length;
  const totalRent = rents.reduce((s, r) => s + r.amount, 0);
  const collectedRent = rents.filter(r => r.status === 'Paid').reduce((s, r) => s + r.amount, 0);

  return (
    <ScrollView style={styles.container}>
      {/* Header Image / Banner */}
      {prop?.image_uri ? (
        <Image source={{ uri: prop.image_uri }} style={styles.banner} />
      ) : (
        <View style={styles.bannerPlaceholder}>
          <Ionicons name={prop?.type === 'Shop' ? 'storefront-outline' : 'home-outline'} size={60} color="rgba(255,255,255,0.6)" />
        </View>
      )}

      <View style={styles.body}>
        {/* Title Row */}
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{prop?.title}</Text>
            <Text style={styles.address}>{prop?.address}</Text>
          </View>
          <StatusBadge status={prop?.status} size="md" />
        </View>

        {/* Quick Stats */}
        <View style={styles.statRow}>
          <View style={styles.miniStat}>
            <Text style={styles.miniStatVal}>{formatCurrency(prop?.rent_amount)}</Text>
            <Text style={styles.miniStatLabel}>Monthly Rent</Text>
          </View>
          <View style={styles.miniDivider} />
          <View style={styles.miniStat}>
            <Text style={styles.miniStatVal}>{paidRents}/{rents.length}</Text>
            <Text style={styles.miniStatLabel}>Months Paid</Text>
          </View>
          <View style={styles.miniDivider} />
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatVal, { color: COLORS.primary }]}>{formatCurrency(collectedRent)}</Text>
            <Text style={styles.miniStatLabel}>Collected</Text>
          </View>
        </View>

        {/* Tenant Info */}
        <Card>
          <SectionTitle title="Tenant Info" action="Manage" onAction={() => navigation.navigate('Tenants')} />
          {tenant ? (
            <>
              <View style={styles.tenantRow}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{tenant.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tenantName}>{tenant.name}</Text>
                  <Text style={styles.tenantSub}>{tenant.phone} · {tenant.occupation}</Text>
                </View>
              </View>
              <View style={styles.infoGrid}>
                <InfoItem label="CNIC" value={tenant.cnic} />
                <InfoItem label="Emergency" value={tenant.emergency_contact} />
                <InfoItem label="Security Deposit" value={formatCurrency(tenant.security_deposit)} />
                <InfoItem label="Move-in Date" value={tenant.move_in_date || '—'} />
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>No tenant assigned. Property is vacant.</Text>
          )}
        </Card>

        {/* Rent History */}
        <Card>
          <SectionTitle title="Rent History" action="View All" onAction={() => navigation.navigate('Rent', { property: prop, tenant })} />
          {rents.length === 0 ? <Text style={styles.emptyText}>No rent records yet.</Text> : rents.map(r => (
            <View key={r.rent_id} style={styles.rentRow}>
              <Text style={styles.rentMonth}>{formatMonth(r.month)}</Text>
              <Text style={styles.rentAmt}>{formatCurrency(r.amount)}</Text>
              <StatusBadge status={r.status} />
            </View>
          ))}
        </Card>

        {/* Electricity Bills */}
        <Card>
          <SectionTitle title="⚡ Electricity Bills" action="Manage" onAction={() => navigation.navigate('Bills', { property: prop })} />
          {elec.length === 0 ? <Text style={styles.emptyText}>No electricity bills.</Text> : elec.map(b => (
            <View key={b.bill_id} style={styles.rentRow}>
              <Text style={styles.rentMonth}>{formatMonth(b.month)}</Text>
              <Text style={styles.rentAmt}>{b.units ? `${b.units} units · ` : ''}{formatCurrency(b.amount)}</Text>
              <StatusBadge status={b.status} />
            </View>
          ))}
        </Card>

        {/* Gas Bills */}
        <Card>
          <SectionTitle title="🔵 Gas Bills" action="Manage" onAction={() => navigation.navigate('Bills', { property: prop })} />
          {gas.length === 0 ? <Text style={styles.emptyText}>No gas bills.</Text> : gas.map(b => (
            <View key={b.bill_id} style={styles.rentRow}>
              <Text style={styles.rentMonth}>{formatMonth(b.month)}</Text>
              <Text style={styles.rentAmt}>{formatCurrency(b.amount)}</Text>
              <StatusBadge status={b.status} />
            </View>
          ))}
        </Card>

        {/* Expenses */}
        <Card>
          <SectionTitle title="🔧 Expenses" action="Manage" onAction={() => navigation.navigate('Expenses', { property: prop })} />
          {expenses.length === 0 ? <Text style={styles.emptyText}>No expenses recorded.</Text> : expenses.map(e => (
            <View key={e.expense_id} style={styles.rentRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rentMonth}>{e.title}</Text>
                <Text style={styles.expCat}>{e.category} · {e.date}</Text>
              </View>
              <Text style={[styles.rentAmt, { color: COLORS.danger }]}>{formatCurrency(e.amount)}</Text>
            </View>
          ))}
        </Card>

        {/* Description */}
        {prop?.description ? (
          <Card>
            <SectionTitle title="Description" />
            <Text style={styles.desc}>{prop.description}</Text>
          </Card>
        ) : null}

        <View style={{ height: 20 }} />
      </View>
    </ScrollView>
  );
}

const InfoItem = ({ label, value }) => (
  <View style={styles.infoItem}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoVal}>{value || '—'}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  banner: { width: '100%', height: 200 },
  bannerPlaceholder: {
    width: '100%', height: 160, backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  body: { padding: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  address: { fontSize: 13, color: COLORS.textMuted, marginTop: 3 },
  statRow: {
    flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 14,
    padding: 14, marginBottom: 14, borderWidth: 0.5, borderColor: COLORS.border,
  },
  miniStat: { flex: 1, alignItems: 'center' },
  miniStatVal: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  miniStatLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  miniDivider: { width: 0.5, backgroundColor: COLORS.border },
  tenantRow: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  tenantName: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  tenantSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoItem: { width: '47%' },
  infoLabel: { fontSize: 11, color: COLORS.textMuted },
  infoVal: { fontSize: 13, color: COLORS.text, fontWeight: '500', marginTop: 2 },
  rentRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 9, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  rentMonth: { fontSize: 13, color: COLORS.text, fontWeight: '500', flex: 1 },
  rentAmt: { fontSize: 13, color: COLORS.textMuted, marginRight: 8 },
  expCat: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  emptyText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', paddingVertical: 10 },
  desc: { fontSize: 13, color: COLORS.text, lineHeight: 20 },
});
