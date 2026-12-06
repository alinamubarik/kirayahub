import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert, FlatList, Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  getAllProperties, getElectricityBills, getGasBills,
  addElectricityBill, addGasBill,
  updateElectricityBillStatus, updateGasBillStatus,
  updateElectricityBillImage, updateGasBillImage,
} from '../database/db';
import { COLORS, formatCurrency, formatMonth } from '../utils/theme';
import { StatusBadge, LoadingView, EmptyView, PrimaryButton } from '../components';

const MONTHS = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06',
                 '2026-07','2026-08','2026-09','2026-10','2026-11','2026-12'];

export default function BillsScreen({ route }) {
  const initProp = route?.params?.property || null;
  const [properties, setProperties] = useState([]);
  const [selectedProp, setSelectedProp] = useState(initProp);
  const [elecBills, setElecBills] = useState([]);
  const [gasBills, setGasBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('electricity');
  const [modalVisible, setModalVisible] = useState(false);
  const [billType, setBillType] = useState('electricity');
  const [form, setForm] = useState({ month: '', units: '', amount: '', due_date: '', status: 'Unpaid', bill_image_uri: '' });
  const [viewerImage, setViewerImage] = useState(null);

  const load = useCallback(async () => {
    const props = await getAllProperties();
    setProperties(props);
    const p = selectedProp || props[0];
    if (p) {
      setSelectedProp(p);
      const [e, g] = await Promise.all([
        getElectricityBills(p.property_id),
        getGasBills(p.property_id),
      ]);
      setElecBills(e);
      setGasBills(g);
    }
    setLoading(false);
  }, [selectedProp?.property_id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectProperty = async (p) => {
    setSelectedProp(p);
    const [e, g] = await Promise.all([
      getElectricityBills(p.property_id),
      getGasBills(p.property_id),
    ]);
    setElecBills(e);
    setGasBills(g);
  };

  const openAdd = (type) => {
    setBillType(type);
    setForm({ month: MONTHS[new Date().getMonth()], units: '', amount: '', due_date: '', status: 'Unpaid', bill_image_uri: '' });
    setModalVisible(true);
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo access to upload a bill image.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: false,
    });
    if (!res.canceled) setForm(f => ({ ...f, bill_image_uri: res.assets[0].uri }));
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow camera access to take a photo of the bill.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (!res.canceled) setForm(f => ({ ...f, bill_image_uri: res.assets[0].uri }));
  };

  const chooseImageSource = () => {
    Alert.alert('Add Bill Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Gallery', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const save = async () => {
    if (!form.month || !form.amount) { Alert.alert('Error', 'Month and amount are required.'); return; }
    if (billType === 'electricity') {
      await addElectricityBill({ property_id: selectedProp.property_id, month: form.month, units: parseInt(form.units) || 0, amount: parseFloat(form.amount), due_date: form.due_date, status: form.status, bill_image_uri: form.bill_image_uri });
    } else {
      await addGasBill({ property_id: selectedProp.property_id, month: form.month, amount: parseFloat(form.amount), due_date: form.due_date, status: form.status, bill_image_uri: form.bill_image_uri });
    }
    setModalVisible(false);
    const [e, g] = await Promise.all([getElectricityBills(selectedProp.property_id), getGasBills(selectedProp.property_id)]);
    setElecBills(e); setGasBills(g);
  };

  const markPaid = async (bill, type) => {
    Alert.alert('Mark as Paid', `Mark this bill as paid?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark Paid', onPress: async () => {
          if (type === 'electricity') await updateElectricityBillStatus(bill.bill_id, 'Paid');
          else await updateGasBillStatus(bill.bill_id, 'Paid');
          const [e, g] = await Promise.all([getElectricityBills(selectedProp.property_id), getGasBills(selectedProp.property_id)]);
          setElecBills(e); setGasBills(g);
        }
      },
    ]);
  };

  const addPhotoToExisting = (bill, type) => {
    Alert.alert('Add Bill Photo', 'Choose an option', [
      {
        text: 'Take Photo', onPress: async () => {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) return;
          const res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
          if (!res.canceled) await saveImageToBill(bill, type, res.assets[0].uri);
        }
      },
      {
        text: 'Choose from Gallery', onPress: async () => {
          const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!permission.granted) return;
          const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6 });
          if (!res.canceled) await saveImageToBill(bill, type, res.assets[0].uri);
        }
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const saveImageToBill = async (bill, type, uri) => {
    if (type === 'electricity') await updateElectricityBillImage(bill.bill_id, uri);
    else await updateGasBillImage(bill.bill_id, uri);
    const [e, g] = await Promise.all([getElectricityBills(selectedProp.property_id), getGasBills(selectedProp.property_id)]);
    setElecBills(e); setGasBills(g);
  };

  const bills = tab === 'electricity' ? elecBills : gasBills;
  const elecUnpaid = elecBills.filter(b => b.status === 'Unpaid').reduce((s, b) => s + b.amount, 0);
  const gasUnpaid = gasBills.filter(b => b.status === 'Unpaid').reduce((s, b) => s + b.amount, 0);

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

      {/* Summary Row */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Ionicons name="flash-outline" size={18} color="#f59e0b" />
          <View>
            <Text style={styles.summaryVal}>{formatCurrency(elecUnpaid)}</Text>
            <Text style={styles.summaryLabel}>Electricity Due</Text>
          </View>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Ionicons name="flame-outline" size={18} color="#3b82f6" />
          <View>
            <Text style={styles.summaryVal}>{formatCurrency(gasUnpaid)}</Text>
            <Text style={styles.summaryLabel}>Gas Due</Text>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === 'electricity' && styles.tabActive]} onPress={() => setTab('electricity')}>
          <Text style={[styles.tabText, tab === 'electricity' && styles.tabTextActive]}>⚡ Electricity</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'gas' && styles.tabActive]} onPress={() => setTab('gas')}>
          <Text style={[styles.tabText, tab === 'gas' && styles.tabTextActive]}>🔵 Gas</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={bills}
        keyExtractor={(i, idx) => String(i.bill_id || idx)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyView message={`No ${tab} bills yet.`} />}
        ListHeaderComponent={
          <TouchableOpacity style={styles.addBtn} onPress={() => openAdd(tab)}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
            <Text style={styles.addBtnText}>Add {tab === 'electricity' ? 'Electricity' : 'Gas'} Bill</Text>
          </TouchableOpacity>
        }
        renderItem={({ item }) => (
          <View style={styles.billCard}>
            <View style={styles.billTopRow}>
              <View style={styles.billLeft}>
                {item.bill_image_uri ? (
                  <TouchableOpacity onPress={() => setViewerImage(item.bill_image_uri)}>
                    <Image source={{ uri: item.bill_image_uri }} style={styles.thumb} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.monthBadge}>
                    <Text style={styles.monthBadgeText}>{formatMonth(item.month)}</Text>
                  </View>
                )}
                <View>
                  {item.bill_image_uri && <Text style={styles.monthBadgeTextSmall}>{formatMonth(item.month)}</Text>}
                  <Text style={styles.billAmount}>{formatCurrency(item.amount)}</Text>
                  {item.units ? <Text style={styles.billSub}>{item.units} units</Text> : null}
                  {item.due_date ? <Text style={styles.billSub}>Due: {item.due_date}</Text> : null}
                </View>
              </View>
              <View style={styles.billRight}>
                <StatusBadge status={item.status} />
                {item.status === 'Unpaid' && (
                  <TouchableOpacity style={styles.markPaidBtn} onPress={() => markPaid(item, tab)}>
                    <Text style={styles.markPaidText}>Mark Paid</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
            <TouchableOpacity style={styles.photoBtn} onPress={() => addPhotoToExisting(item, tab)}>
              <Ionicons name={item.bill_image_uri ? 'image-outline' : 'camera-outline'} size={14} color={COLORS.primary} />
              <Text style={styles.photoBtnText}>{item.bill_image_uri ? 'Replace Bill Photo' : 'Add Bill Photo'}</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Add Bill Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add {billType === 'electricity' ? 'Electricity' : 'Gas'} Bill</Text>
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

          {billType === 'electricity' && (
            <>
              <Text style={styles.fieldLabel}>Units Consumed</Text>
              <TextInput style={styles.input} value={form.units} onChangeText={v => setForm(f => ({ ...f, units: v }))} keyboardType="numeric" placeholder="e.g. 350" placeholderTextColor={COLORS.textLight} />
            </>
          )}

          <Text style={styles.fieldLabel}>Amount (Rs)</Text>
          <TextInput style={styles.input} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" placeholder="e.g. 8500" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Due Date</Text>
          <TextInput style={styles.input} value={form.due_date} onChangeText={v => setForm(f => ({ ...f, due_date: v }))} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Status</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {['Unpaid', 'Paid'].map(s => (
              <TouchableOpacity key={s} style={[styles.propChip, form.status === s && styles.propChipActive]} onPress={() => setForm(f => ({ ...f, status: s }))}>
                <Text style={[styles.propChipText, form.status === s && styles.propChipTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Bill Photo / Proof (optional)</Text>
          <TouchableOpacity style={styles.imagePicker} onPress={chooseImageSource}>
            {form.bill_image_uri ? (
              <Image source={{ uri: form.bill_image_uri }} style={styles.pickedImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera-outline" size={26} color={COLORS.textMuted} />
                <Text style={styles.imagePlaceholderText}>Tap to take photo or upload bill image</Text>
              </View>
            )}
          </TouchableOpacity>
          {form.bill_image_uri ? (
            <TouchableOpacity onPress={() => setForm(f => ({ ...f, bill_image_uri: '' }))} style={{ marginTop: 6 }}>
              <Text style={{ color: COLORS.danger, fontSize: 12 }}>Remove photo</Text>
            </TouchableOpacity>
          ) : null}

          <PrimaryButton title="Save Bill" onPress={save} style={{ marginTop: 16, marginBottom: 40 }} />
        </ScrollView>
      </Modal>

      {/* Full Screen Image Viewer */}
      <Modal visible={!!viewerImage} transparent animationType="fade">
        <View style={styles.viewerBackdrop}>
          <TouchableOpacity style={styles.viewerClose} onPress={() => setViewerImage(null)}>
            <Ionicons name="close-circle" size={36} color="#fff" />
          </TouchableOpacity>
          {viewerImage && <Image source={{ uri: viewerImage }} style={styles.viewerImage} resizeMode="contain" />}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  propScroll: { backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  propScrollInner: { padding: 10, gap: 8, flexDirection: 'row' },
  propChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 0.5, borderColor: COLORS.border, backgroundColor: COLORS.white },
  propChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  propChipText: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  propChipTextActive: { color: COLORS.white },
  summaryRow: {
    flexDirection: 'row', backgroundColor: COLORS.white, padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryVal: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  summaryLabel: { fontSize: 11, color: COLORS.textMuted },
  summaryDivider: { width: 0.5, backgroundColor: COLORS.border, marginHorizontal: 10 },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  tab: { flex: 1, padding: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, color: COLORS.textMuted, fontWeight: '500' },
  tabTextActive: { color: COLORS.primary },
  list: { padding: 14 },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8, marginBottom: 12,
  },
  addBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  billCard: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10,
    borderWidth: 0.5, borderColor: COLORS.border,
  },
  billTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLeft: { flexDirection: 'row', gap: 12, alignItems: 'center', flex: 1 },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: COLORS.background },
  monthBadge: { backgroundColor: COLORS.primaryLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  monthBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  monthBadgeTextSmall: { fontSize: 11, fontWeight: '600', color: COLORS.primary, marginBottom: 1 },
  billAmount: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  billSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  billRight: { alignItems: 'flex-end', gap: 6 },
  markPaidBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  markPaidText: { color: COLORS.white, fontSize: 11, fontWeight: '600' },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10,
    paddingTop: 9, borderTopWidth: 0.5, borderTopColor: COLORS.border, alignSelf: 'flex-start',
  },
  photoBtnText: { fontSize: 12, color: COLORS.primary, fontWeight: '500' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  saveText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  fieldLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, marginTop: 14 },
  input: { borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.text, backgroundColor: COLORS.white },
  imagePicker: { borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 12, overflow: 'hidden' },
  pickedImage: { width: '100%', height: 180 },
  imagePlaceholder: { height: 110, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, gap: 8, paddingHorizontal: 20 },
  imagePlaceholderText: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center' },
  viewerBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', alignItems: 'center' },
  viewerClose: { position: 'absolute', top: 50, right: 20, zIndex: 10 },
  viewerImage: { width: '100%', height: '80%' },
});
