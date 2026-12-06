import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, ScrollView, TextInput, Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getExpenses, addExpense, getAllProperties } from '../database/db';
import { COLORS, formatCurrency } from '../utils/theme';
import { PrimaryButton, LoadingView, EmptyView } from '../components';

const CATEGORIES = ['Maintenance', 'Repair', 'Cleaning', 'Renovation', 'Plumbing', 'Electrical', 'Painting', 'Other'];

export default function ExpensesScreen({ route }) {
  const initProp = route?.params?.property || null;
  const [properties, setProperties] = useState([]);
  const [selectedProp, setSelectedProp] = useState(initProp);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Maintenance', amount: '', date: new Date().toISOString().slice(0, 10), notes: '', property_id: '' });

  const load = useCallback(async () => {
    const props = await getAllProperties();
    setProperties(props);
    const p = selectedProp || null;
    const exps = await getExpenses(p?.property_id || null);
    setExpenses(exps);
    setLoading(false);
  }, [selectedProp?.property_id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const selectProp = async (p) => {
    setSelectedProp(p);
    const exps = await getExpenses(p?.property_id || null);
    setExpenses(exps);
  };

  const openAdd = () => {
    setForm({ title: '', category: 'Maintenance', amount: '', date: new Date().toISOString().slice(0, 10), notes: '', property_id: String(selectedProp?.property_id || '') });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.title.trim()) { Alert.alert('Error', 'Title is required.'); return; }
    if (!form.amount) { Alert.alert('Error', 'Amount is required.'); return; }
    await addExpense({ ...form, amount: parseFloat(form.amount), property_id: form.property_id ? parseInt(form.property_id) : null });
    setModalVisible(false);
    const exps = await getExpenses(selectedProp?.property_id || null);
    setExpenses(exps);
  };

  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);

  if (loading) return <LoadingView />;

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propScroll} contentContainerStyle={styles.propScrollInner}>
        <TouchableOpacity style={[styles.propChip, !selectedProp && styles.propChipActive]} onPress={() => selectProp(null)}>
          <Text style={[styles.propChipText, !selectedProp && styles.propChipTextActive]}>All Properties</Text>
        </TouchableOpacity>
        {properties.map(p => (
          <TouchableOpacity key={p.property_id} style={[styles.propChip, selectedProp?.property_id === p.property_id && styles.propChipActive]} onPress={() => selectProp(p)}>
            <Text style={[styles.propChipText, selectedProp?.property_id === p.property_id && styles.propChipTextActive]}>{p.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={expenses}
        keyExtractor={(i, idx) => String(i.expense_id || idx)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyView message="No expenses recorded yet." />}
        ListHeaderComponent={
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Expenses</Text>
              <Text style={styles.summaryVal}>{formatCurrency(totalExpense)}</Text>
              <Text style={styles.summaryCount}>{expenses.length} records</Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
              <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
              <Text style={styles.addBtnText}>Add Expense</Text>
            </TouchableOpacity>
          </>
        }
        renderItem={({ item }) => (
          <View style={styles.expCard}>
            <View style={styles.expIcon}>
              <Ionicons name="construct-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.expTitle}>{item.title}</Text>
              <Text style={styles.expMeta}>{item.category} · {item.date}</Text>
              {item.property_title && <Text style={styles.expProp}>{item.property_title}</Text>}
              {item.notes ? <Text style={styles.expNotes}>{item.notes}</Text> : null}
            </View>
            <Text style={styles.expAmount}>{formatCurrency(item.amount)}</Text>
          </View>
        )}
      />

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Expense</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>Title *</Text>
          <TextInput style={styles.input} value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. Plumber repair" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.typeRow}>
            {CATEGORIES.map(c => (
              <TouchableOpacity key={c} style={[styles.typeChip, form.category === c && styles.typeChipActive]} onPress={() => setForm(f => ({ ...f, category: c }))}>
                <Text style={[styles.typeChipText, form.category === c && styles.typeChipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Amount (Rs) *</Text>
          <TextInput style={styles.input} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" placeholder="5000" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Date</Text>
          <TextInput style={styles.input} value={form.date} onChangeText={v => setForm(f => ({ ...f, date: v }))} placeholder="YYYY-MM-DD" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Property</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 4 }}>
              <TouchableOpacity style={[styles.typeChip, !form.property_id && styles.typeChipActive]} onPress={() => setForm(f => ({ ...f, property_id: '' }))}>
                <Text style={[styles.typeChipText, !form.property_id && styles.typeChipTextActive]}>None</Text>
              </TouchableOpacity>
              {properties.map(p => (
                <TouchableOpacity key={p.property_id} style={[styles.typeChip, String(form.property_id) === String(p.property_id) && styles.typeChipActive]} onPress={() => setForm(f => ({ ...f, property_id: String(p.property_id) }))}>
                  <Text style={[styles.typeChipText, String(form.property_id) === String(p.property_id) && styles.typeChipTextActive]}>{p.title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.fieldLabel}>Notes</Text>
          <TextInput style={[styles.input, { height: 80 }]} value={form.notes} onChangeText={v => setForm(f => ({ ...f, notes: v }))} placeholder="Optional notes…" multiline placeholderTextColor={COLORS.textLight} />

          <PrimaryButton title="Add Expense" onPress={save} style={{ marginTop: 16, marginBottom: 40 }} />
        </ScrollView>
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
  list: { padding: 14 },
  summaryCard: {
    backgroundColor: COLORS.primary, borderRadius: 14, padding: 16, marginBottom: 12, alignItems: 'center',
  },
  summaryLabel: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  summaryVal: { fontSize: 26, fontWeight: '700', color: COLORS.white, marginTop: 4 },
  summaryCount: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8, marginBottom: 12,
  },
  addBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  expCard: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10,
    flexDirection: 'row', gap: 12, alignItems: 'flex-start',
    borderWidth: 0.5, borderColor: COLORS.border,
  },
  expIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  expTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  expMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  expProp: { fontSize: 11, color: COLORS.primary, marginTop: 2 },
  expNotes: { fontSize: 11, color: COLORS.textMuted, marginTop: 2, fontStyle: 'italic' },
  expAmount: { fontSize: 15, fontWeight: '700', color: COLORS.danger },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  saveText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  fieldLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, marginTop: 14 },
  input: { borderWidth: 0.5, borderColor: COLORS.border, borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.text, backgroundColor: COLORS.white },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 0.5, borderColor: COLORS.border, backgroundColor: COLORS.white },
  typeChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeChipText: { fontSize: 13, color: COLORS.text },
  typeChipTextActive: { color: COLORS.white, fontWeight: '500' },
});
