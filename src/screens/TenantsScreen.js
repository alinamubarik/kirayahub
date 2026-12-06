import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, Alert, Modal, ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllTenants, getAllProperties, addTenant, updateTenant, deleteTenant } from '../database/db';
import { COLORS, formatCurrency } from '../utils/theme';
import { PrimaryButton, LoadingView, EmptyView, Divider } from '../components';

const defaultForm = {
  name: '', cnic: '', phone: '', emergency_contact: '', occupation: '',
  address: '', property_id: '', rent_amount: '', security_deposit: '',
  move_in_date: '', move_out_date: '',
};

export default function TenantsScreen({ navigation }) {
  const [tenants, setTenants] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editPropId, setEditPropId] = useState(null);
  const [form, setForm] = useState(defaultForm);

  const load = useCallback(async () => {
    const [t, p] = await Promise.all([getAllTenants(), getAllProperties()]);
    setTenants(t);
    setProperties(p);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = tenants.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    (t.cnic || '').includes(search) ||
    (t.phone || '').includes(search) ||
    (t.property_title || '').toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditId(null); setEditPropId(null); setForm(defaultForm); setModalVisible(true); };
  const openEdit = (t) => {
    setEditId(t.tenant_id);
    setEditPropId(t.property_id);
    setForm({
      name: t.name, cnic: t.cnic || '', phone: t.phone || '',
      emergency_contact: t.emergency_contact || '', occupation: t.occupation || '',
      address: t.address || '', property_id: String(t.property_id || ''),
      rent_amount: String(t.rent_amount || ''), security_deposit: String(t.security_deposit || ''),
      move_in_date: t.move_in_date || '', move_out_date: t.move_out_date || '',
    });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.name.trim()) { Alert.alert('Error', 'Tenant name is required.'); return; }
    const data = {
      ...form,
      property_id: form.property_id ? parseInt(form.property_id) : null,
      rent_amount: parseFloat(form.rent_amount) || 0,
      security_deposit: parseFloat(form.security_deposit) || 0,
    };
    if (editId) await updateTenant(editId, data);
    else await addTenant(data);
    setModalVisible(false);
    load();
  };

  const remove = (t) => {
    Alert.alert('Remove Tenant', `Remove "${t.name}" from the system?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await deleteTenant(t.tenant_id, t.property_id); load(); } },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{item.name}</Text>
            <View style={styles.activeBadge}><Text style={styles.activeBadgeText}>Active</Text></View>
          </View>
          <Text style={styles.property}>{item.property_title || 'No Property'} · {item.property_address || ''}</Text>
          <Text style={styles.rent}>{formatCurrency(item.rent_amount)}/mo · Since {item.move_in_date || '—'}</Text>
        </View>
      </View>
      <Divider />
      <View style={styles.infoGrid}>
        <InfoRow icon="card-outline" label="CNIC" value={item.cnic || '—'} />
        <InfoRow icon="call-outline" label="Phone" value={item.phone || '—'} />
        <InfoRow icon="cash-outline" label="Deposit" value={formatCurrency(item.security_deposit)} />
        <InfoRow icon="people-outline" label="Emergency" value={item.emergency_contact || '—'} />
        <InfoRow icon="briefcase-outline" label="Occupation" value={item.occupation || '—'} />
        <InfoRow icon="calendar-outline" label="Move-in" value={item.move_in_date || '—'} />
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.primaryLight }]} onPress={() => openEdit(item)}>
          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
          <Text style={[styles.actionText, { color: COLORS.primary }]}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: COLORS.dangerLight }]} onPress={() => remove(item)}>
          <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
          <Text style={[styles.actionText, { color: COLORS.danger }]}>Remove</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: COLORS.background }]}
          onPress={() => navigation.navigate('Rent', { property: { property_id: item.property_id, title: item.property_title }, tenant: item })}
        >
          <Ionicons name="cash-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.actionText}>Rent</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) return <LoadingView />;

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search tenant, CNIC, phone…"
          placeholderTextColor={COLORS.textLight}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => String(i.tenant_id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyView message="No tenants found. Add your first tenant!" />}
        ListHeaderComponent={
          <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="person-add-outline" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>Add Tenant</Text>
          </TouchableOpacity>
        }
      />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{editId ? 'Edit Tenant' : 'Add Tenant'}</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Field label="Full Name *" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} placeholder="Ali Ahmed" />
          <Field label="CNIC" value={form.cnic} onChange={v => setForm(f => ({ ...f, cnic: v }))} placeholder="42101-1234567-1" keyboardType="numeric" />
          <Field label="Phone Number" value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} placeholder="0300-1234567" keyboardType="phone-pad" />
          <Field label="Emergency Contact" value={form.emergency_contact} onChange={v => setForm(f => ({ ...f, emergency_contact: v }))} placeholder="0311-9876543" keyboardType="phone-pad" />
          <Field label="Occupation" value={form.occupation} onChange={v => setForm(f => ({ ...f, occupation: v }))} placeholder="Engineer" />
          <Field label="Home Address" value={form.address} onChange={v => setForm(f => ({ ...f, address: v }))} placeholder="Permanent address" />

          <Text style={styles.fieldLabel}>Assign Property</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
            <View style={styles.propRow}>
              <TouchableOpacity
                style={[styles.propChip, !form.property_id && styles.propChipActive]}
                onPress={() => setForm(f => ({ ...f, property_id: '' }))}
              >
                <Text style={[styles.propChipText, !form.property_id && styles.propChipTextActive]}>None</Text>
              </TouchableOpacity>
              {properties.map(p => (
                <TouchableOpacity
                  key={p.property_id}
                  style={[styles.propChip, String(form.property_id) === String(p.property_id) && styles.propChipActive]}
                  onPress={() => setForm(f => ({ ...f, property_id: String(p.property_id), rent_amount: String(p.rent_amount) }))}
                >
                  <Text style={[styles.propChipText, String(form.property_id) === String(p.property_id) && styles.propChipTextActive]}>{p.title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Field label="Monthly Rent (Rs)" value={form.rent_amount} onChange={v => setForm(f => ({ ...f, rent_amount: v }))} placeholder="30000" keyboardType="numeric" />
          <Field label="Security Deposit (Rs)" value={form.security_deposit} onChange={v => setForm(f => ({ ...f, security_deposit: v }))} placeholder="60000" keyboardType="numeric" />
          <Field label="Move-in Date (YYYY-MM-DD)" value={form.move_in_date} onChange={v => setForm(f => ({ ...f, move_in_date: v }))} placeholder="2024-01-01" />
          <Field label="Move-out Date (optional)" value={form.move_out_date} onChange={v => setForm(f => ({ ...f, move_out_date: v }))} placeholder="2025-12-31" />

          <PrimaryButton title={editId ? 'Update Tenant' : 'Add Tenant'} onPress={save} style={{ marginTop: 8, marginBottom: 40 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.infoRow}>
    <Ionicons name={icon} size={14} color={COLORS.primary} style={{ marginTop: 1 }} />
    <View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoVal}>{value}</Text>
    </View>
  </View>
);

const Field = ({ label, value, onChange, placeholder, keyboardType }) => (
  <>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={COLORS.textLight}
      keyboardType={keyboardType || 'default'}
    />
  </>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    margin: 12, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 0.5, borderColor: COLORS.border, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  list: { padding: 12, paddingTop: 0 },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8, marginBottom: 12,
  },
  addBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14,
    marginBottom: 12, borderWidth: 0.5, borderColor: COLORS.border,
  },
  cardHeader: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  activeBadge: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  activeBadgeText: { fontSize: 11, color: COLORS.primary, fontWeight: '500' },
  property: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  rent: { fontSize: 12, color: COLORS.primary, marginTop: 2, fontWeight: '500' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  infoRow: { flexDirection: 'row', gap: 6, width: '47%' },
  infoLabel: { fontSize: 10, color: COLORS.textMuted },
  infoVal: { fontSize: 12, color: COLORS.text, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 8, borderRadius: 8,
  },
  actionText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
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
  propRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  propChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    borderWidth: 0.5, borderColor: COLORS.border, backgroundColor: COLORS.white,
  },
  propChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  propChipText: { fontSize: 13, color: COLORS.text },
  propChipTextActive: { color: COLORS.white, fontWeight: '500' },
});
