import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Alert, Modal, ScrollView, TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllProperties, getRentByProperty, getTenantByProperty, addRentPayment, updateRentStatus } from '../database/db';
import { COLORS, formatCurrency, formatMonth, statusColor } from '../utils/theme';
import { StatusBadge, LoadingView, EmptyView, PrimaryButton, Card, SectionTitle } from '../components';

const MONTHS = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06',
                 '2026-07','2026-08','2026-09','2026-10','2026-11','2026-12'];
const METHODS = ['Cash', 'Bank Transfer', 'Easypaisa', 'JazzCash', 'Cheque'];

export default function RentScreen({ route }) {
  const initProp = route?.params?.property || null;
  const initTenant = route?.params?.tenant || null;

  const [properties, setProperties] = useState([]);
  const [selectedProp, setSelectedProp] = useState(initProp);
  const [tenant, setTenant] = useState(initTenant);
  const [rents, setRents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editRent, setEditRent] = useState(null);
  const [form, setForm] = useState({ month: '', amount: '', status: 'Paid', payment_date: new Date().toISOString().slice(0, 10), payment_method: 'Cash', remarks: '' });

  const load = useCallback(async () => {
    const props = await getAllProperties();
    setProperties(props);
    if (!selectedProp && props.length > 0) {
      const p = props[0];
      setSelectedProp(p);
      const t = await getTenantByProperty(p.property_id);
      setTenant(t);
      const r = await getRentByProperty(p.property_id);
      setRents(r);
    } else if (selectedProp) {
      const t = await getTenantByProperty(selectedProp.property_id);
      setTenant(t);
      const r = await getRentByProperty(selectedProp.property_id);
      setRents(r);
    }
    setLoading(false);
  }, [selectedProp]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectProperty = async (p) => {
    setSelectedProp(p);
    const t = await getTenantByProperty(p.property_id);
    setTenant(t);
    const r = await getRentByProperty(p.property_id);
    setRents(r);
  };

  const openAdd = () => {
    setEditRent(null);
    setForm({ month: MONTHS[new Date().getMonth()], amount: String(selectedProp?.rent_amount || ''), status: 'Paid', payment_date: new Date().toISOString().slice(0, 10), payment_method: 'Cash', remarks: '' });
    setModalVisible(true);
  };

  const openMarkPaid = (r) => {
    setEditRent(r);
    setForm({ month: r.month, amount: String(r.amount), status: 'Paid', payment_date: new Date().toISOString().slice(0, 10), payment_method: 'Cash', remarks: r.remarks || '' });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.month) { Alert.alert('Error', 'Select a month.'); return; }
    if (!form.amount) { Alert.alert('Error', 'Enter amount.'); return; }
    if (editRent) {
      await updateRentStatus(editRent.rent_id, form.status, form.payment_date);
    } else {
      await addRentPayment({
        property_id: selectedProp.property_id,
        tenant_id: tenant?.tenant_id,
        month: form.month,
        amount: parseFloat(form.amount),
        status: form.status,
        payment_date: form.payment_date,
        payment_method: form.payment_method,
        remarks: form.remarks,
      });
    }
    setModalVisible(false);
    const r = await getRentByProperty(selectedProp.property_id);
    setRents(r);
  };

  const paidTotal = rents.filter(r => r.status === 'Paid').reduce((s, r) => s + r.amount, 0);
  const pendingTotal = rents.filter(r => r.status !== 'Paid').reduce((s, r) => s + r.amount, 0);

  if (loading) return <LoadingView />;

  return (
    <View style={styles.container}>
      {/* Property Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propScroll} contentContainerStyle={styles.propScrollInner}>
        {properties.map(p => (
          <TouchableOpacity
            key={p.property_id}
            style={[styles.propChip, selectedProp?.property_id === p.property_id && styles.propChipActive]}
            onPress={() => selectProperty(p)}
          >
            <Text style={[styles.propChipText, selectedProp?.property_id === p.property_id && styles.propChipTextActive]}>{p.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={rents}
        keyExtractor={i => String(i.rent_id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyView message="No rent records for this property." />}
        ListHeaderComponent={
          <>
            {/* Summary */}
            {selectedProp && (
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryVal}>{formatCurrency(paidTotal)}</Text>
                    <Text style={styles.summaryLabel}>Collected</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryVal, { color: COLORS.danger }]}>{formatCurrency(pendingTotal)}</Text>
                    <Text style={styles.summaryLabel}>Pending</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryVal}>{rents.length}</Text>
                    <Text style={styles.summaryLabel}>Months</Text>
                  </View>
                </View>
                {tenant && (
                  <View style={styles.tenantBanner}>
                    <Ionicons name="person-circle-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.tenantBannerText}>{tenant.name} · {formatCurrency(selectedProp.rent_amount)}/mo</Text>
                  </View>
                )}
              </View>
            )}
            <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
              <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
              <Text style={styles.addBtnText}>Record Payment</Text>
            </TouchableOpacity>
          </>
        }
        renderItem={({ item }) => {
          const { bg, text } = statusColor(item.status);
          return (
            <View style={styles.rentCard}>
              <View style={styles.rentLeft}>
                <View style={styles.monthBadge}>
                  <Text style={styles.monthBadgeText}>{formatMonth(item.month)}</Text>
                </View>
                <View>
                  <Text style={styles.rentAmount}>{formatCurrency(item.amount)}</Text>
                  {item.payment_date && <Text style={styles.rentDate}>Paid: {item.payment_date}</Text>}
                  {item.payment_method && <Text style={styles.rentDate}>{item.payment_method}</Text>}
                  {item.remarks ? <Text style={styles.rentDate}>"{item.remarks}"</Text> : null}
                </View>
              </View>
              <View style={styles.rentRight}>
                <View style={[styles.statusPill, { backgroundColor: bg }]}>
                  <Text style={[styles.statusPillText, { color: text }]}>{item.status}</Text>
                </View>
                {item.status !== 'Paid' && (
                  <TouchableOpacity style={styles.markPaidBtn} onPress={() => openMarkPaid(item)}>
                    <Text style={styles.markPaidText}>Mark Paid</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* Record/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{editRent ? 'Update Payment' : 'Record Payment'}</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>Month</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              {MONTHS.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.propChip, form.month === m && styles.propChipActive]}
                  onPress={() => setForm(f => ({ ...f, month: m }))}
                >
                  <Text style={[styles.propChipText, form.month === m && styles.propChipTextActive]}>{formatMonth(m)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.fieldLabel}>Amount (Rs)</Text>
          <TextInput
            style={styles.input}
            value={form.amount}
            onChangeText={v => setForm(f => ({ ...f, amount: v }))}
            keyboardType="numeric"
            placeholder="30000"
            placeholderTextColor={COLORS.textLight}
          />

          <Text style={styles.fieldLabel}>Status</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['Paid', 'Unpaid', 'Partial'].map(s => (
              <TouchableOpacity
                key={s}
                style={[styles.propChip, form.status === s && styles.propChipActive]}
                onPress={() => setForm(f => ({ ...f, status: s }))}
              >
                <Text style={[styles.propChipText, form.status === s && styles.propChipTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Payment Date</Text>
          <TextInput
            style={styles.input}
            value={form.payment_date}
            onChangeText={v => setForm(f => ({ ...f, payment_date: v }))}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textLight}
          />

          <Text style={styles.fieldLabel}>Payment Method</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              {METHODS.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.propChip, form.payment_method === m && styles.propChipActive]}
                  onPress={() => setForm(f => ({ ...f, payment_method: m }))}
                >
                  <Text style={[styles.propChipText, form.payment_method === m && styles.propChipTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.fieldLabel}>Remarks (optional)</Text>
          <TextInput
            style={styles.input}
            value={form.remarks}
            onChangeText={v => setForm(f => ({ ...f, remarks: v }))}
            placeholder="Any notes about this payment"
            placeholderTextColor={COLORS.textLight}
          />

          <PrimaryButton title="Save Payment" onPress={save} style={{ marginTop: 16, marginBottom: 40 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  propScroll: { backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  propScrollInner: { padding: 10, gap: 8, flexDirection: 'row' },
  propChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    borderWidth: 0.5, borderColor: COLORS.border, backgroundColor: COLORS.white,
  },
  propChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  propChipText: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  propChipTextActive: { color: COLORS.white },
  list: { padding: 14 },
  summaryCard: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14,
    marginBottom: 12, borderWidth: 0.5, borderColor: COLORS.border,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  summaryLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  summaryDivider: { width: 0.5, height: 30, backgroundColor: COLORS.border },
  tenantBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.primaryLight, borderRadius: 8, padding: 8, marginTop: 10,
  },
  tenantBannerText: { fontSize: 13, color: COLORS.primary, fontWeight: '500' },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8, marginBottom: 12,
  },
  addBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  rentCard: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14,
    marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 0.5, borderColor: COLORS.border,
  },
  rentLeft: { flexDirection: 'row', gap: 12, alignItems: 'center', flex: 1 },
  monthBadge: {
    backgroundColor: COLORS.primaryLight, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 6,
  },
  monthBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  rentAmount: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  rentDate: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  rentRight: { alignItems: 'flex-end', gap: 6 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusPillText: { fontSize: 11, fontWeight: '600' },
  markPaidBtn: {
    backgroundColor: COLORS.primary, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 8,
  },
  markPaidText: { color: COLORS.white, fontSize: 11, fontWeight: '600' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  saveText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  fieldLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 10,
    padding: 12, fontSize: 14, color: COLORS.text, backgroundColor: COLORS.white,
  },
});
