import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AdminEmployeesScreen from '../screens/admin/AdminEmployeesScreen';
import AdminEmployeesStack from './AdminEmployeesStack';
import { Pressable, Text } from 'react-native';
import { useAuth } from '../context/AuthContext';

const Tab = createBottomTabNavigator();

export default function AdminTabs() {
  const { logout } = useAuth();

  return (
    <Tab.Navigator screenOptions={{ headerRight: () => (
      <Pressable onPress={logout} style={{ marginRight: 12 }}><Text>Logout</Text></Pressable>
    ) }}>
      <Tab.Screen
        name="Create Employee"
        component={AdminEmployeesScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ color }}>➕</Text>,
        }}
      />
      <Tab.Screen
        name="Employees"
        component={AdminEmployeesStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => <Text style={{ color }}>👥</Text>,
        }}
      />
    </Tab.Navigator>
  );
}
