import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { getDatabase } from '../database/db';
import { COLORS, formatCurrency } from '../utils/theme';
import { Card, SectionTitle } from '../components';

const DB_NAME = 'kirayahub.db';
const DB_PATH = `${FileSystem.documentDirectory}SQLite/${DB_NAME}`;
const BACKUP_DIR = `${FileSystem.documentDirectory}KirayaHub_Backups/`;

export default function BackupScreen() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [dbSize, setDbSize] = useState(null);

  const loadBackups = useCallback(async () => {
    try {
      const dirInfo = await FileSystem.getInfoAsync(BACKUP_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(BACKUP_DIR, { intermediates: true });
      }
      const files = await FileSystem.readDirectoryAsync(BACKUP_DIR);
      const backupFiles = files
        .filter(f => f.endsWith('.kirayahub_backup'))
        .sort()
        .reverse();

      const details = await Promise.all(backupFiles.map(async f => {
        const info = await FileSystem.getInfoAsync(BACKUP_DIR + f);
        return { name: f, path: BACKUP_DIR + f, size: info.size, modTime: info.modificationTime };
      }));
      setBackups(details);

      const dbInfo = await FileSystem.getInfoAsync(DB_PATH);
      if (dbInfo.exists) setDbSize(dbInfo.size);
    } catch (e) {
      console.log('loadBackups error:', e);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadBackups(); }, [loadBackups]));

  const createBackup = async () => {
    setLoading(true);
    setLoadingMsg('Creating backup…');
    try {
      const dbInfo = await FileSystem.getInfoAsync(DB_PATH);
      if (!dbInfo.exists) {
        Alert.alert('Error', 'Database file not found.');
        return;
      }

      const now = new Date();
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
      const backupName = `KirayaHub_${stamp}.kirayahub_backup`;
      const backupPath = BACKUP_DIR + backupName;

      await FileSystem.copyAsync({ from: DB_PATH, to: backupPath });
      await loadBackups();
      Alert.alert('✅ Backup Created', `Saved as:\n${backupName}\n\nYou can also share it to Google Drive or WhatsApp for extra safety.`);
    } catch (e) {
      Alert.alert('Backup Failed', e.message);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  };

  const shareBackup = async (backup) => {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) { Alert.alert('Sharing not available on this device.'); return; }
      await Sharing.shareAsync(backup.path, {
        mimeType: 'application/octet-stream',
        dialogTitle: 'Share KirayaHub Backup',
        UTI: 'public.data',
      });
    } catch (e) {
      Alert.alert('Share Failed', e.message);
    }
  };

  const deleteBackup = (backup) => {
    Alert.alert('Delete Backup', `Delete "${backup.name}"?\nThis cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await FileSystem.deleteAsync(backup.path);
          loadBackups();
        }
      },
    ]);
  };

  const restoreBackup = async (backup) => {
    Alert.alert(
      '⚠️ Restore Backup',
      `Restoring "${backup.name}" will REPLACE all current data.\n\nMake sure you have a fresh backup of current data before restoring.\n\nContinue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore', style: 'destructive', onPress: async () => {
            setLoading(true);
            setLoadingMsg('Restoring backup…');
            try {
              // Close current DB connections by reinitialising
              await FileSystem.copyAsync({ from: backup.path, to: DB_PATH });
              setLoading(false);
              Alert.alert(
                '✅ Restored Successfully',
                'Backup has been restored. Please restart the app for changes to take effect.',
                [{ text: 'OK' }]
              );
            } catch (e) {
              Alert.alert('Restore Failed', e.message);
            } finally {
              setLoading(false);
              setLoadingMsg('');
            }
          }
        },
      ]
    );
  };

  const importBackup = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file.name.endsWith('.kirayahub_backup')) {
        Alert.alert('Invalid File', 'Please select a valid KirayaHub backup file (.kirayahub_backup)');
        return;
      }
      const destPath = BACKUP_DIR + file.name;
      await FileSystem.copyAsync({ from: file.uri, to: destPath });
      await loadBackups();
      Alert.alert('✅ Imported', `"${file.name}" added to your backups. You can now restore it.`);
    } catch (e) {
      Alert.alert('Import Failed', e.message);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatDate = (ts) => {
    if (!ts) return '—';
    return new Date(ts * 1000).toLocaleString('en-PK');
  };

  return (
    <ScrollView style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.white} />
          <Text style={styles.loadingText}>{loadingMsg}</Text>
        </View>
      )}

      <View style={styles.body}>
        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusIcon}>
            <Ionicons name="shield-checkmark" size={32} color={COLORS.white} />
          </View>
          <Text style={styles.statusTitle}>Data Protection</Text>
          <Text style={styles.statusSub}>Your database is stored safely on this device</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusItem}>
              <Text style={styles.statusVal}>{backups.length}</Text>
              <Text style={styles.statusLabel}>Backups</Text>
            </View>
            <View style={styles.statusDivider} />
            <View style={styles.statusItem}>
              <Text style={styles.statusVal}>{formatSize(dbSize)}</Text>
              <Text style={styles.statusLabel}>DB Size</Text>
            </View>
            <View style={styles.statusDivider} />
            <View style={styles.statusItem}>
              <Text style={styles.statusVal}>{backups.length > 0 ? '✅' : '⚠️'}</Text>
              <Text style={styles.statusLabel}>Status</Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        <Card>
          <SectionTitle title="Backup Actions" />

          <TouchableOpacity style={styles.actionRow} onPress={createBackup}>
            <View style={[styles.actionIcon, { backgroundColor: '#e8f5e9' }]}>
              <Ionicons name="save-outline" size={22} color={COLORS.primary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Create Backup Now</Text>
              <Text style={styles.actionSub}>Save a copy of all your data locally</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textLight} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionRow} onPress={importBackup}>
            <View style={[styles.actionIcon, { backgroundColor: '#e3f2fd' }]}>
              <Ionicons name="cloud-download-outline" size={22} color="#1565c0" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Import Backup File</Text>
              <Text style={styles.actionSub}>Load a .kirayahub_backup from storage</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textLight} />
          </TouchableOpacity>
        </Card>

        {/* How to keep safe */}
        <Card>
          <SectionTitle title="💡 Keep Your Data Safe" />
          <TipRow icon="checkmark-circle" color="#1a7a4a" text="Create a backup every month" />
          <TipRow icon="logo-whatsapp" color="#25d366" text="Share backup to WhatsApp (Saved Messages) for cloud copy" />
          <TipRow icon="logo-google" color="#ea4335" text="Share backup to Google Drive for permanent storage" />
          <TipRow icon="phone-portrait-outline" color="#555" text="If changing phones, restore backup on new device" />
          <TipRow icon="warning-outline" color="#e65100" text="Never uninstall the app without backing up first" />
        </Card>

        {/* Backup List */}
        <Card>
          <SectionTitle title={`Saved Backups (${backups.length})`} />
          {backups.length === 0 ? (
            <View style={styles.emptyBackup}>
              <Ionicons name="folder-open-outline" size={40} color={COLORS.textLight} />
              <Text style={styles.emptyText}>No backups yet.</Text>
              <Text style={styles.emptySubText}>Tap "Create Backup Now" to make your first backup.</Text>
            </View>
          ) : (
            backups.map((b, i) => (
              <View key={i} style={styles.backupItem}>
                <View style={styles.backupIcon}>
                  <Ionicons name="document" size={20} color={COLORS.primary} />
                </View>
                <View style={styles.backupInfo}>
                  <Text style={styles.backupName} numberOfLines={1}>{b.name.replace('.kirayahub_backup', '')}</Text>
                  <Text style={styles.backupMeta}>{formatSize(b.size)} · {formatDate(b.modTime)}</Text>
                </View>
                <View style={styles.backupActions}>
                  <TouchableOpacity style={styles.miniBtn} onPress={() => shareBackup(b)}>
                    <Ionicons name="share-outline" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.miniBtn} onPress={() => restoreBackup(b)}>
                    <Ionicons name="refresh-outline" size={16} color={COLORS.warning} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.miniBtn} onPress={() => deleteBackup(b)}>
                    <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </Card>

        <View style={{ height: 20 }} />
      </View>
    </ScrollView>
  );
}

const TipRow = ({ icon, color, text }) => (
  <View style={styles.tipRow}>
    <Ionicons name={icon} size={18} color={color} />
    <Text style={styles.tipText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(26,122,74,0.85)', zIndex: 99,
    justifyContent: 'center', alignItems: 'center', gap: 12,
  },
  loadingText: { color: COLORS.white, fontSize: 16, fontWeight: '500' },
  body: { padding: 14 },
  statusCard: {
    backgroundColor: COLORS.primary, borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 14,
  },
  statusIcon: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 10,
  },
  statusTitle: { fontSize: 18, fontWeight: '700', color: COLORS.white },
  statusSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 4, textAlign: 'center' },
  statusRow: { flexDirection: 'row', marginTop: 16, width: '100%' },
  statusItem: { flex: 1, alignItems: 'center' },
  statusVal: { fontSize: 18, fontWeight: '700', color: COLORS.white },
  statusLabel: { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
  statusDivider: { width: 0.5, backgroundColor: 'rgba(255,255,255,0.3)' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  actionInfo: { flex: 1 },
  actionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  actionSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  divider: { height: 0.5, backgroundColor: COLORS.border, marginVertical: 8 },
  tipRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 7, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  tipText: { fontSize: 13, color: COLORS.text, flex: 1, lineHeight: 19 },
  emptyBackup: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyText: { fontSize: 15, fontWeight: '500', color: COLORS.textMuted },
  emptySubText: { fontSize: 12, color: COLORS.textLight, textAlign: 'center' },
  backupItem: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: COLORS.border,
  },
  backupIcon: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center',
  },
  backupInfo: { flex: 1 },
  backupName: { fontSize: 13, fontWeight: '500', color: COLORS.text },
  backupMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  backupActions: { flexDirection: 'row', gap: 4 },
  miniBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: COLORS.background,
    justifyContent: 'center', alignItems: 'center',
  },
});
