import 'react-native-gesture-handler';
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import DashboardScreen from '../screens/DashboardScreen';
import PropertiesScreen from '../screens/PropertiesScreen';
import PropertyDetailScreen from '../screens/PropertyDetailScreen';
import TenantsScreen from '../screens/TenantsScreen';
import RentScreen from '../screens/RentScreen';
import BillsScreen from '../screens/BillsScreen';
import CalendarScreen from '../screens/CalendarScreen';
import ReportsScreen from '../screens/ReportsScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import BackupScreen from '../screens/BackupScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const PRIMARY = '#1a7a4a';

const headerOptions = {
  headerStyle: { backgroundColor: PRIMARY },
  headerTitleStyle: { color: '#fff', fontSize: 17, fontWeight: '600' },
  headerTintColor: '#fff',
};

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="DashboardMain" component={DashboardScreen} options={{ title: 'KirayaHub', headerLeft: () => null }} />
    </Stack.Navigator>
  );
}
function PropertiesStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="PropertiesList" component={PropertiesScreen} options={{ title: 'Properties' }} />
      <Stack.Screen name="PropertyDetail" component={PropertyDetailScreen} options={({ route }) => ({ title: route.params?.property?.title || 'Detail' })} />
    </Stack.Navigator>
  );
}
function TenantsStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="TenantsList" component={TenantsScreen} options={{ title: 'Tenants' }} />
    </Stack.Navigator>
  );
}
function RentStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="RentMain" component={RentScreen} options={{ title: 'Rent Management' }} />
    </Stack.Navigator>
  );
}
function BillsStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="BillsMain" component={BillsScreen} options={{ title: 'Utility Bills' }} />
    </Stack.Navigator>
  );
}
function CalendarStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="CalendarMain" component={CalendarScreen} options={{ title: 'Calendar & Reminders' }} />
    </Stack.Navigator>
  );
}
function ReportsStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="ReportsMain" component={ReportsScreen} options={{ title: 'Reports' }} />
      <Stack.Screen name="Expenses" component={ExpensesScreen} options={{ title: 'Expenses' }} />
    </Stack.Navigator>
  );
}
function BackupStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="BackupMain" component={BackupScreen} options={{ title: 'Backup & Restore' }} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: '#aaa',
        tabBarStyle: {
          borderTopWidth: 0.5,
          borderTopColor: '#e0e0e0',
          height: 60,
          paddingBottom: 8,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '500' },
        tabBarIcon: ({ focused, color }) => {
          const icons = {
            Dashboard: focused ? 'grid' : 'grid-outline',
            Properties: focused ? 'business' : 'business-outline',
            Tenants: focused ? 'people' : 'people-outline',
            Rent: focused ? 'cash' : 'cash-outline',
            Bills: focused ? 'flash' : 'flash-outline',
            Calendar: focused ? 'calendar' : 'calendar-outline',
            Reports: focused ? 'bar-chart' : 'bar-chart-outline',
            Backup: focused ? 'shield-checkmark' : 'shield-checkmark-outline',
          };
          return <Ionicons name={icons[route.name]} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} />
      <Tab.Screen name="Properties" component={PropertiesStack} />
      <Tab.Screen name="Tenants" component={TenantsStack} />
      <Tab.Screen name="Rent" component={RentStack} />
      <Tab.Screen name="Bills" component={BillsStack} />
      <Tab.Screen name="Calendar" component={CalendarStack} />
      <Tab.Screen name="Reports" component={ReportsStack} />
      <Tab.Screen name="Backup" component={BackupStack} />
    </Tab.Navigator>
  );
}
