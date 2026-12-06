import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  getDashboardStats, getMonthlyIncomeChart, getAllProperties,
  getRentByProperty, getElectricityBills, getGasBills, getExpenses,
} from '../database/db';
import { COLORS, formatCurrency, formatMonth } from '../utils/theme';
import { Card, SectionTitle, LoadingView } from '../components';

export default function ReportsScreen() {
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [properties, setProperties] = useState([]);
  const [pendingItems, setPendingItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    const [s, c, props] = await Promise.all([getDashboardStats(), getMonthlyIncomeChart(), getAllProperties()]);
    setStats(s);
    setChartData(c);
    setProperties(props);
    const pending = [];
    for (const p of props) {
      const rents = await getRentByProperty(p.property_id);
      const unpaid = rents.filter(r => r.status !== 'Paid');
      for (const r of unpaid) pending.push({ property: p.title, type: 'Rent', month: r.month, amount: r.amount, status: r.status });
      const elec = await getElectricityBills(p.property_id);
      for (const b of elec.filter(b => b.status === 'Unpaid')) pending.push({ property: p.title, type: 'Electricity', month: b.month, amount: b.amount, status: b.status });
      const gas = await getGasBills(p.property_id);
      for (const b of gas.filter(b => b.status === 'Unpaid')) pending.push({ property: p.title, type: 'Gas', month: b.month, amount: b.amount, status: b.status });
    }
    setPendingItems(pending);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const maxIncome = Math.max(...chartData.map(d => d.income), 1);

  const exportPDF = async () => {
    setExporting(true);
    try {
      const rows = chartData.map(d => `
        <tr>
          <td>${d.month}</td>
          <td>Rs ${d.income.toLocaleString()}</td>
          <td>Rs ${d.expense.toLocaleString()}</td>
          <td>Rs ${(d.income - d.expense).toLocaleString()}</td>
        </tr>`).join('');

      const pendingRows = pendingItems.map(p => `
        <tr>
          <td>${p.property}</td>
          <td>${p.type}</td>
          <td>${formatMonth(p.month)}</td>
          <td>Rs ${p.amount.toLocaleString()}</td>
          <td><span style="color:${p.status === 'Partial' ? '#e65100' : '#c62828'}">${p.status}</span></td>
        </tr>`).join('');

      const html = `
      <html><head><style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #1a1a1a; }
        h1 { color: #1a7a4a; border-bottom: 2px solid #1a7a4a; padding-bottom: 8px; }
        h2 { color: #1a7a4a; margin-top: 24px; font-size: 16px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th { background: #1a7a4a; color: white; padding: 10px 8px; text-align: left; font-size: 13px; }
        td { padding: 8px; border-bottom: 1px solid #eee; font-size: 12px; }
        tr:nth-child(even) td { background: #f9f9f9; }
        .summary { display: flex; gap: 16px; flex-wrap: wrap; margin: 16px 0; }
        .stat { background: #f0f9f4; border: 1px solid #1a7a4a; border-radius: 8px; padding: 12px 16px; min-width: 140px; }
        .stat .label { font-size: 11px; color: #888; }
        .stat .val { font-size: 18px; font-weight: bold; color: #1a7a4a; margin-top: 4px; }
        .footer { margin-top: 40px; font-size: 11px; color: #aaa; text-align: center; }
      </style></head><body>
        <h1>🏠 KirayaHub — Property Report</h1>
        <p style="color:#888;font-size:12px">Generated: ${new Date().toLocaleString('en-PK')} | Total Properties: ${stats?.totalProperties}</p>

        <h2>Summary</h2>
        <div class="summary">
          <div class="stat"><div class="label">Monthly Income</div><div class="val">Rs ${stats?.monthlyIncome?.toLocaleString()}</div></div>
          <div class="stat"><div class="label">Pending Rent</div><div class="val" style="color:#c62828">Rs ${stats?.pendingRent?.toLocaleString()}</div></div>
          <div class="stat"><div class="label">Pending Bills</div><div class="val" style="color:#e65100">Rs ${stats?.pendingBills?.toLocaleString()}</div></div>
          <div class="stat"><div class="label">Properties</div><div class="val">${stats?.totalProperties} (${stats?.occupied} occupied)</div></div>
        </div>

        <h2>Monthly Income vs Expense</h2>
        <table>
          <tr><th>Month</th><th>Income</th><th>Expense</th><th>Net</th></tr>
          ${rows}
        </table>

        <h2>Pending Payments</h2>
        ${pendingItems.length === 0 ? '<p style="color:#1a7a4a">✅ All payments are up to date!</p>' : `
        <table>
          <tr><th>Property</th><th>Type</th><th>Month</th><th>Amount</th><th>Status</th></tr>
          ${pendingRows}
        </table>`}

        <div class="footer">KirayaHub — Property Management App &nbsp;|&nbsp; Confidential</div>
      </body></html>`;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share KirayaHub Report' });
    } catch (e) {
      Alert.alert('Export Failed', e.message);
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingView />;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} colors={[COLORS.primary]} />}
    >
      <View style={styles.body}>
        {/* Summary Stats */}
        <View style={styles.statGrid}>
          <StatBox label="Monthly Income" value={formatCurrency(stats?.monthlyIncome)} color={COLORS.primary} />
          <StatBox label="Pending Rent" value={formatCurrency(stats?.pendingRent)} color={COLORS.danger} />
          <StatBox label="Pending Bills" value={formatCurrency(stats?.pendingBills)} color={COLORS.warning} />
          <StatBox label="Total Properties" value={`${stats?.totalProperties}`} sub={`${stats?.occupied} occ.`} color={COLORS.primary} />
        </View>

        {/* Monthly Income Chart */}
        <Card>
          <SectionTitle title="Monthly Income" />
          {chartData.map((d, i) => (
            <View key={i} style={styles.barRow}>
              <Text style={styles.barLabel}>{d.month}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${(d.income / maxIncome) * 100}%` }]} />
              </View>
              <Text style={styles.barVal}>{formatCurrency(d.income)}</Text>
            </View>
          ))}
        </Card>

        {/* Expenses Bar */}
        <Card>
          <SectionTitle title="Monthly Expenses" />
          {chartData.map((d, i) => (
            <View key={i} style={styles.barRow}>
              <Text style={styles.barLabel}>{d.month}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${(d.expense / maxIncome) * 100}%`, backgroundColor: COLORS.danger }]} />
              </View>
              <Text style={[styles.barVal, { color: COLORS.danger }]}>{formatCurrency(d.expense)}</Text>
            </View>
          ))}
        </Card>

        {/* Pending Payments */}
        <Card>
          <SectionTitle title="Pending Payments" />
          {pendingItems.length === 0
            ? <Text style={styles.allGood}>✅ All payments up to date!</Text>
            : pendingItems.map((item, i) => (
              <View key={i} style={styles.pendingRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pendingProp}>{item.property}</Text>
                  <Text style={styles.pendingMeta}>{item.type} · {formatMonth(item.month)}</Text>
                </View>
                <View style={styles.pendingRight}>
                  <Text style={[styles.pendingAmt, { color: item.status === 'Partial' ? COLORS.warning : COLORS.danger }]}>{formatCurrency(item.amount)}</Text>
                  <Text style={[styles.pendingStatus, { color: item.status === 'Partial' ? COLORS.warning : COLORS.danger }]}>{item.status}</Text>
                </View>
              </View>
            ))
          }
        </Card>

        {/* Property Overview */}
        <Card>
          <SectionTitle title="Properties Overview" />
          {properties.map(p => (
            <View key={p.property_id} style={styles.propRow}>
              <View style={styles.propIcon}>
                <Ionicons name={p.type === 'Shop' ? 'storefront-outline' : 'home-outline'} size={18} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.propTitle}>{p.title}</Text>
                <Text style={styles.propAddr}>{p.address}</Text>
              </View>
              <View style={styles.propRight}>
                <Text style={styles.propRent}>{formatCurrency(p.rent_amount)}</Text>
                <Text style={[styles.propStatus, { color: p.status === 'Occupied' ? COLORS.success : COLORS.textMuted }]}>{p.status}</Text>
              </View>
            </View>
          ))}
        </Card>

        {/* Export */}
        <TouchableOpacity style={styles.exportBtn} onPress={exportPDF} disabled={exporting}>
          <Ionicons name="document-text-outline" size={20} color={COLORS.white} />
          <Text style={styles.exportBtnText}>{exporting ? 'Generating PDF…' : 'Export as PDF'}</Text>
        </TouchableOpacity>

        <View style={{ height: 20 }} />
      </View>
    </ScrollView>
  );
}

const StatBox = ({ label, value, sub, color }) => (
  <View style={[styles.statBox, { borderLeftColor: color }]}>
    <Text style={styles.statBoxLabel}>{label}</Text>
    <Text style={[styles.statBoxVal, { color }]}>{value}</Text>
    {sub ? <Text style={styles.statBoxSub}>{sub}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { padding: 14 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statBox: {
    width: '47%', backgroundColor: COLORS.white, borderRadius: 12, padding: 12,
    borderWidth: 0.5, borderColor: COLORS.border, borderLeftWidth: 3,
  },
  statBoxLabel: { fontSize: 11, color: COLORS.textMuted },
  statBoxVal: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  statBoxSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  barLabel: { width: 32, fontSize: 11, color: COLORS.textMuted },
  barTrack: { flex: 1, height: 8, backgroundColor: COLORS.primaryLight, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  barVal: { width: 80, fontSize: 11, color: COLORS.text, fontWeight: '500', textAlign: 'right' },
  allGood: { fontSize: 14, color: COLORS.primary, textAlign: 'center', paddingVertical: 12 },
  pendingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  pendingProp: { fontSize: 13, fontWeight: '500', color: COLORS.text },
  pendingMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  pendingRight: { alignItems: 'flex-end' },
  pendingAmt: { fontSize: 14, fontWeight: '700' },
  pendingStatus: { fontSize: 11, marginTop: 2 },
  propRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  propIcon: { width: 36, height: 36, borderRadius: 9, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  propTitle: { fontSize: 13, fontWeight: '500', color: COLORS.text },
  propAddr: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  propRight: { alignItems: 'flex-end' },
  propRent: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  propStatus: { fontSize: 11, marginTop: 2 },
  exportBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', padding: 14, gap: 8, marginTop: 4,
  },
  exportBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
});
