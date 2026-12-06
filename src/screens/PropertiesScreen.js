import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, Alert, Modal, ScrollView, Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getAllProperties, addProperty, updateProperty, deleteProperty } from '../database/db';
import { COLORS, formatCurrency, statusColor } from '../utils/theme';
import { StatusBadge, PrimaryButton, OutlineButton, LoadingView, EmptyView } from '../components';

const PROPERTY_TYPES = ['House', 'Shop', 'Apartment', 'Office', 'Warehouse'];

const defaultForm = { title: '', type: 'House', address: '', rent_amount: '', status: 'Vacant', description: '', image_uri: '' };

export default function PropertiesScreen({ navigation }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(defaultForm);

  const load = useCallback(async () => {
    const data = await getAllProperties();
    setProperties(data);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = properties.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    (p.address || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.tenant_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditId(null); setForm(defaultForm); setModalVisible(true); };
  const openEdit = (p) => {
    setEditId(p.property_id);
    setForm({ title: p.title, type: p.type, address: p.address || '', rent_amount: String(p.rent_amount), status: p.status, description: p.description || '', image_uri: p.image_uri || '' });
    setModalVisible(true);
  };

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!res.canceled) setForm(f => ({ ...f, image_uri: res.assets[0].uri }));
  };

  const save = async () => {
    if (!form.title.trim()) { Alert.alert('Error', 'Property name is required.'); return; }
    const data = { ...form, rent_amount: parseFloat(form.rent_amount) || 0 };
    if (editId) await updateProperty(editId, data);
    else await addProperty(data);
    setModalVisible(false);
    load();
  };

  const remove = (p) => {
    Alert.alert('Delete Property', `Delete "${p.title}"? All associated data will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteProperty(p.property_id); load(); } },
    ]);
  };

  const renderItem = ({ item }) => {
    const { bg, text } = statusColor(item.status);
    return (
      <TouchableOpacity style={styles.propCard} onPress={() => navigation.navigate('PropertyDetail', { property: item })} activeOpacity={0.85}>
        <View style={styles.propLeft}>
          <View style={styles.propIcon}>
            <Ionicons name={item.type === 'Shop' ? 'storefront-outline' : 'home-outline'} size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.propTitleRow}>
              <Text style={styles.propTitle}>{item.title}</Text>
              <View style={[styles.badge, { backgroundColor: bg }]}>
                <Text style={[styles.badgeText, { color: text }]}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.propAddress}>{item.address}</Text>
            <Text style={styles.propRent}>{formatCurrency(item.rent_amount)} / month</Text>
            {item.tenant_name && <Text style={styles.propTenant}>Tenant: {item.tenant_name}</Text>}
          </View>
        </View>
        <View style={styles.propActions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('PropertyDetail', { property: item })}>
            <Ionicons name="eye-outline" size={16} color={COLORS.primary} />
            <Text style={[styles.actionText, { color: COLORS.primary }]}>View</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => openEdit(item)}>
            <Ionicons name="create-outline" size={16} color={COLORS.textMuted} />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={() => remove(item)}>
            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
            <Text style={[styles.actionText, { color: COLORS.danger }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) return <LoadingView />;

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search property, tenant…"
          placeholderTextColor={COLORS.textLight}
          value={search}
          onChangeText={setSearch}
        />
        {search ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={COLORS.textMuted} /></TouchableOpacity> : null}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => String(i.property_id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyView message="No properties found. Add your first property!" />}
        ListHeaderComponent={
          <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>Add Property</Text>
          </TouchableOpacity>
        }
      />

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>{editId ? 'Edit Property' : 'Add Property'}</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>Property Name *</Text>
          <TextInput style={styles.input} value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. House #15" />

          <Text style={styles.fieldLabel}>Property Type</Text>
          <View style={styles.typeRow}>
            {PROPERTY_TYPES.map(t => (
              <TouchableOpacity key={t} style={[styles.typeBtn, form.type === t && styles.typeBtnActive]} onPress={() => setForm(f => ({ ...f, type: t }))}>
                <Text style={[styles.typeBtnText, form.type === t && styles.typeBtnTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput style={styles.input} value={form.address} onChangeText={v => setForm(f => ({ ...f, address: v }))} placeholder="F-10, Islamabad" />

          <Text style={styles.fieldLabel}>Monthly Rent (Rs)</Text>
          <TextInput style={styles.input} value={form.rent_amount} onChangeText={v => setForm(f => ({ ...f, rent_amount: v }))} placeholder="30000" keyboardType="numeric" />

          <Text style={styles.fieldLabel}>Status</Text>
          <View style={styles.typeRow}>
            {['Vacant', 'Occupied'].map(s => (
              <TouchableOpacity key={s} style={[styles.typeBtn, form.status === s && styles.typeBtnActive]} onPress={() => setForm(f => ({ ...f, status: s }))}>
                <Text style={[styles.typeBtnText, form.status === s && styles.typeBtnTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput style={[styles.input, { height: 80 }]} value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} placeholder="Optional description…" multiline />

          <Text style={styles.fieldLabel}>Property Image</Text>
          <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
            {form.image_uri
              ? <Image source={{ uri: form.image_uri }} style={styles.pickedImage} />
              : <View style={styles.imagePlaceholder}><Ionicons name="camera-outline" size={28} color={COLORS.textMuted} /><Text style={styles.imagePlaceholderText}>Tap to pick image</Text></View>
            }
          </TouchableOpacity>

          <PrimaryButton title={editId ? 'Update Property' : 'Add Property'} onPress={save} style={{ marginTop: 8, marginBottom: 40 }} />
        </ScrollView>
      </Modal>
    </View>
  );
}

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
  propCard: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 12,
    borderWidth: 0.5, borderColor: COLORS.border,
  },
  propLeft: { flexDirection: 'row', gap: 12 },
  propIcon: {
    width: 46, height: 46, borderRadius: 12, backgroundColor: COLORS.primaryLight,
    justifyContent: 'center', alignItems: 'center',
  },
  propTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  propTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text, flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: '500' },
  propAddress: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  propRent: { fontSize: 13, color: COLORS.primary, fontWeight: '500', marginTop: 4 },
  propTenant: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  propActions: { flexDirection: 'row', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 0.5, borderTopColor: COLORS.border },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.background },
  actionText: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  saveText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  modalBody: { padding: 16 },
  fieldLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 10,
    padding: 12, fontSize: 14, color: COLORS.text, backgroundColor: COLORS.white,
  },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeBtn: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    borderWidth: 0.5, borderColor: COLORS.border, backgroundColor: COLORS.white,
  },
  typeBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeBtnText: { fontSize: 13, color: COLORS.text },
  typeBtnTextActive: { color: COLORS.white, fontWeight: '500' },
  imagePicker: {
    borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 12,
    overflow: 'hidden', marginTop: 4,
  },
  pickedImage: { width: '100%', height: 180 },
  imagePlaceholder: {
    height: 120, justifyContent: 'center', alignItems: 'center',
    backgroundColor: COLORS.background, gap: 8,
  },
  imagePlaceholderText: { fontSize: 13, color: COLORS.textMuted },
});
