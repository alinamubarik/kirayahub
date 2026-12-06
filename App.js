import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { getDatabase } from './src/database/db';
import AppNavigator from './src/navigation/AppNavigator';

const PRIMARY = '#1a7a4a';

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getDatabase()
      .then(() => setReady(true))
      .catch(e => setError(e.message));
  }, []);

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Startup Error</Text>
        <Text style={styles.errorDetail}>{error}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={styles.loadingText}>Loading KirayaHub…</Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer>
        <StatusBar style="light" backgroundColor={PRIMARY} />
        <AppNavigator />
      </NavigationContainer>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#fff', gap: 12, padding: 24,
  },
  loadingText: { fontSize: 16, color: PRIMARY, fontWeight: '500' },
  errorTitle: { fontSize: 16, color: '#c62828', fontWeight: '700' },
  errorDetail: { fontSize: 13, color: '#888', textAlign: 'center' },
});
