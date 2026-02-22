import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text } from 'react-native';
import AdminEmployeesScreen from '../screens/admin/AdminEmployeesScreen';
import AdminEmployeesStack from './AdminEmployeesStack';
import { useAuth } from '../context/AuthContext';

const Tab = createBottomTabNavigator();

export default function AdminTabs() {
  const { logout } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={{
        headerRight: () => (
          <Pressable onPress={logout} style={{ marginRight: 12 }}>
            <Text>Logout</Text>
          </Pressable>
        ),
      }}>
      <Tab.Screen
        name="Create Employee"
        component={AdminEmployeesScreen}
        options={{
          tabBarIcon: ({ color }) => <Ionicons name="person-add-outline" size={20} color={color} />,
        }}
      />
      <Tab.Screen
        name="Employees"
        component={AdminEmployeesStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color }) => <Ionicons name="people-outline" size={20} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
