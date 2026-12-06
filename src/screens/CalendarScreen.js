import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert, FlatList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllEvents, addEvent, deleteEvent, getAllProperties } from '../database/db';
import { COLORS } from '../utils/theme';
import { PrimaryButton, LoadingView } from '../components';

const EVENT_TYPES = ['Rent', 'Bill', 'Contract', 'Visit', 'Maintenance', 'General'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const typeColor = (type) => {
  switch (type) {
    case 'Rent': return '#1a7a4a';
    case 'Bill': return '#e65100';
    case 'Contract': return '#1565c0';
    case 'Visit': return '#6a1b9a';
    case 'Maintenance': return '#c62828';
    default: return '#555';
  }
};

export default function CalendarScreen() {
  const [events, setEvents] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [form, setForm] = useState({ title: '', date: '', description: '', type: 'General', property_id: '' });

  const load = useCallback(async () => {
    const [e, p] = await Promise.all([getAllEvents(), getAllProperties()]);
    setEvents(e);
    setProperties(p);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventDates = new Set(events.map(e => e.date?.slice(0, 10)));
  const today = new Date().toISOString().slice(0, 10);

  const prevMonth = () => { const d = new Date(currentDate); d.setMonth(d.getMonth() - 1); setCurrentDate(d); };
  const nextMonth = () => { const d = new Date(currentDate); d.setMonth(d.getMonth() + 1); setCurrentDate(d); };

  const dateStr = (day) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const dayEvents = selectedDate ? events.filter(e => e.date?.startsWith(selectedDate)) : [];
  const upcomingEvents = events.filter(e => e.date >= today).slice(0, 10);

  const openAdd = (date = '') => {
    setForm({ title: '', date: date || today, description: '', type: 'General', property_id: '' });
    setModalVisible(true);
  };

  const save = async () => {
    if (!form.title.trim()) { Alert.alert('Error', 'Title is required.'); return; }
    if (!form.date) { Alert.alert('Error', 'Date is required.'); return; }
    await addEvent({ ...form, property_id: form.property_id ? parseInt(form.property_id) : null });
    setModalVisible(false);
    load();
  };

  const remove = (e) => {
    Alert.alert('Delete Event', `Delete "${e.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteEvent(e.event_id); load(); } },
    ]);
  };

  if (loading) return <LoadingView />;

  return (
    <ScrollView style={styles.container}>
      {/* Calendar Header */}
      <View style={styles.calHeader}>
        <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.calTitle}>{MONTH_NAMES[month]} {year}</Text>
        <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Calendar Grid */}
      <View style={styles.calGrid}>
        {DAY_NAMES.map(d => (
          <View key={d} style={styles.calCell}>
            <Text style={styles.dayName}>{d}</Text>
          </View>
        ))}
        {Array(firstDay).fill(null).map((_, i) => <View key={`e${i}`} style={styles.calCell} />)}
        {Array(daysInMonth).fill(null).map((_, i) => {
          const day = i + 1;
          const ds = dateStr(day);
          const isToday = ds === today;
          const hasEvent = eventDates.has(ds);
          const isSelected = ds === selectedDate;
          return (
            <TouchableOpacity
              key={day}
              style={styles.calCell}
              onPress={() => setSelectedDate(isSelected ? null : ds)}
            >
              <View style={[
                styles.dayCircle,
                isToday && styles.todayCircle,
                isSelected && !isToday && styles.selectedCircle,
              ]}>
                <Text style={[styles.dayText, isToday && styles.todayText, isSelected && !isToday && styles.selectedText]}>
                  {day}
                </Text>
              </View>
              {hasEvent && <View style={[styles.eventDot, isToday && { backgroundColor: '#fff' }]} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.body}>
        {/* Selected Day Events */}
        {selectedDate && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Events on {selectedDate}</Text>
              <TouchableOpacity onPress={() => openAdd(selectedDate)}>
                <Text style={styles.addLink}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {dayEvents.length === 0
              ? <Text style={styles.emptyText}>No events. Tap + Add to create one.</Text>
              : dayEvents.map(e => <EventRow key={e.event_id} event={e} onDelete={remove} />)
            }
          </View>
        )}

        {/* Add Event Button */}
        <TouchableOpacity style={styles.addBtn} onPress={() => openAdd()}>
          <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
          <Text style={styles.addBtnText}>Add Reminder / Event</Text>
        </TouchableOpacity>

        {/* Upcoming Events */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Events</Text>
          {upcomingEvents.length === 0
            ? <Text style={styles.emptyText}>No upcoming events.</Text>
            : upcomingEvents.map(e => <EventRow key={e.event_id} event={e} onDelete={remove} />)
          }
        </View>
      </View>

      {/* Add Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setModalVisible(false)}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Event</Text>
          <TouchableOpacity onPress={save}>
            <Text style={styles.saveText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.fieldLabel}>Title *</Text>
          <TextInput style={styles.input} value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} placeholder="e.g. Collect Rent" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Date (YYYY-MM-DD) *</Text>
          <TextInput style={styles.input} value={form.date} onChangeText={v => setForm(f => ({ ...f, date: v }))} placeholder="2026-06-15" placeholderTextColor={COLORS.textLight} />

          <Text style={styles.fieldLabel}>Event Type</Text>
          <View style={styles.typeRow}>
            {EVENT_TYPES.map(t => (
              <TouchableOpacity key={t} style={[styles.typeChip, form.type === t && { backgroundColor: typeColor(t), borderColor: typeColor(t) }]} onPress={() => setForm(f => ({ ...f, type: t }))}>
                <Text style={[styles.typeChipText, form.type === t && { color: '#fff' }]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.fieldLabel}>Related Property (optional)</Text>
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

          <Text style={styles.fieldLabel}>Description</Text>
          <TextInput style={[styles.input, { height: 80 }]} value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} placeholder="Optional notes…" multiline placeholderTextColor={COLORS.textLight} />

          <PrimaryButton title="Add Event" onPress={save} style={{ marginTop: 16, marginBottom: 40 }} />
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const EventRow = ({ event, onDelete }) => (
  <View style={styles.eventRow}>
    <View style={[styles.eventTypeDot, { backgroundColor: typeColor(event.type) }]} />
    <View style={{ flex: 1 }}>
      <Text style={styles.eventTitle}>{event.title}</Text>
      <Text style={styles.eventMeta}>{event.date} · {event.type}{event.property_title ? ` · ${event.property_title}` : ''}</Text>
      {event.description ? <Text style={styles.eventDesc}>{event.description}</Text> : null}
    </View>
    <TouchableOpacity onPress={() => onDelete(event)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
      <Ionicons name="trash-outline" size={16} color={COLORS.textLight} />
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  calHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.white, padding: 14, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  calTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  navBtn: { padding: 6 },
  calGrid: {
    flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.white,
    borderBottomWidth: 0.5, borderBottomColor: COLORS.border, padding: 8,
  },
  calCell: { width: '14.28%', alignItems: 'center', paddingVertical: 4 },
  dayName: { fontSize: 11, color: COLORS.textMuted, fontWeight: '500', marginBottom: 4 },
  dayCircle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  todayCircle: { backgroundColor: COLORS.primary },
  selectedCircle: { backgroundColor: COLORS.primaryLight },
  dayText: { fontSize: 13, color: COLORS.text },
  todayText: { color: COLORS.white, fontWeight: '700' },
  selectedText: { color: COLORS.primary, fontWeight: '600' },
  eventDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 2 },
  body: { padding: 14 },
  section: {
    backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 12,
    borderWidth: 0.5, borderColor: COLORS.border,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  addLink: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  addBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 13, gap: 8, marginBottom: 12,
  },
  addBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  emptyText: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center', padding: 10 },
  eventRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  eventTypeDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  eventTitle: { fontSize: 13, fontWeight: '500', color: COLORS.text },
  eventMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  eventDesc: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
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
