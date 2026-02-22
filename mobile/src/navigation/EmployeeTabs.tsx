import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import EmployeeSalaryScreen from '../screens/employee/EmployeeSalaryScreen';
import { Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

const Tab = createBottomTabNavigator();

export default function EmployeeTabs() {
  const { logout } = useAuth();

  return (
    <Tab.Navigator screenOptions={{ headerRight: () => (
      <Pressable onPress={logout} style={{ marginRight: 12 }}><Text>Logout</Text></Pressable>
    ) }}>
      <Tab.Screen
        name="My Salary"
        component={EmployeeSalaryScreen}
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="wallet-outline" size={20} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
