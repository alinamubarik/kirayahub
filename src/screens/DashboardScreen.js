import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import { getDashboardStats, getMonthlyIncomeChart, getAllEvents } from '../database/db';
import { COLORS, formatCurrency } from '../utils/theme';
import { Card, SectionTitle, StatCard, LoadingView } from '../components';

const W = Dimensions.get('window').width;

export default function DashboardScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [chart, setChart] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, c, e] = await Promise.all([getDashboardStats(), getMonthlyIncomeChart(), getAllEvents()]);
      setStats(s); setChart(c); setEvents(e.slice(0, 5));
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) return <LoadingView />;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const chartData = {
    labels: chart.map(d => d.month),
    datasets: [{ data: chart.map(d => Math.round(d.income / 1000) || 0) }],
  };

  return (
    <ScrollView style={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting}, Sir 👋</Text>
          <Text style={styles.date}>{new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Text>
        </View>
        <TouchableOpacity style={styles.bellBtn} onPress={() => navigation.navigate('Calendar')}>
          <Ionicons name="notifications-outline" size={22} color="#fff" />
          {stats?.upcomingEvents > 0 && <View style={styles.dot}><Text style={styles.dotText}>{stats.upcomingEvents}</Text></View>}
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <View style={styles.row}>
          <StatCard label="Monthly Income" value={formatCurrency(stats?.monthlyIncome)} sub="This month" green style={styles.half} />
          <StatCard label="Properties" value={String(stats?.totalProperties || 0)} sub={`${stats?.occupied} occ · ${stats?.vacant} vacant`} style={styles.half} />
        </View>
        <View style={styles.row}>
          <StatCard label="Pending Rent" value={formatCurrency(stats?.pendingRent)} sub={`${stats?.rentDue} due`} danger style={styles.half} />
          <StatCard label="Pending Bills" value={formatCurrency(stats?.pendingBills)} sub={`${stats?.billsDue} overdue`} warning style={styles.half} />
        </View>
        <View style={styles.row}>
          <StatCard label="Expenses" value={formatCurrency(stats?.monthlyExpenses)} sub="This month" style={styles.half} />
          <StatCard label="Events" value={String(stats?.upcomingEvents || 0)} sub="Upcoming" style={styles.half} />
        </View>

        {chart.length > 0 && (
          <Card>
            <SectionTitle title="Income (Rs '000)" />
            <BarChart
              data={chartData}
              width={W - 56}
              height={160}
              yAxisSuffix="K"
              chartConfig={{
                backgroundColor: '#fff', backgroundGradientFrom: '#fff', backgroundGradientTo: '#fff',
                decimalPlaces: 0, color: () => COLORS.primary, labelColor: () => COLORS.textMuted,
                barPercentage: 0.6,
              }}
              style={{ borderRadius: 8, marginLeft: -16 }}
              fromZero showBarTops={false}
            />
          </Card>
        )}

        <Card>
          <SectionTitle title="Upcoming Events" action="View All" onAction={() => navigation.navigate('Calendar')} />
          {events.length === 0
            ? <Text style={styles.empty}>No upcoming events</Text>
            : events.map(e => (
              <TouchableOpacity key={e.event_id} style={styles.eventRow} onPress={() => navigation.navigate('Calendar')}>
                <View style={styles.eventDate}>
                  <Text style={styles.eventDateTxt}>{new Date(e.date).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eventTitle}>{e.title}</Text>
                  <Text style={styles.eventSub}>{e.property_title || e.description || ''}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
              </TouchableOpacity>
            ))}
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.primary, padding: 20, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greeting: { fontSize: 18, fontWeight: '700', color: '#fff' },
  date: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  bellBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  dot: { position: 'absolute', top: 0, right: 0, backgroundColor: '#ff5252', borderRadius: 8, width: 16, height: 16, justifyContent: 'center', alignItems: 'center' },
  dotText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  body: { padding: 14 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  half: { flex: 1 },
  empty: { color: COLORS.textMuted, fontSize: 13, textAlign: 'center', padding: 10 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  eventDate: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 5, paddingHorizontal: 8, minWidth: 48, alignItems: 'center' },
  eventDateTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  eventTitle: { fontSize: 13, fontWeight: '500', color: COLORS.text },
  eventSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
});
