import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Pressable, Text } from 'react-native';
import AdminEmployeeListScreen from '../screens/admin/AdminEmployeeListScreen';
import AdminEmployeeDetailScreen from '../screens/admin/AdminEmployeeDetailScreen';
import { useAuth } from '../context/AuthContext';

const Stack = createNativeStackNavigator();

export default function AdminEmployeesStack() {
  const { logout } = useAuth();

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="EmployeeList"
        component={AdminEmployeeListScreen}
        options={{
          title: 'Employees',
          headerRight: () => (
            <Pressable onPress={logout} style={{ marginRight: 12 }}>
              <Text>Logout</Text>
            </Pressable>
          ),
        }}
      />
      <Stack.Screen
        name="EmployeeDetail"
        component={AdminEmployeeDetailScreen}
        options={{
          title: 'Employee Details',
          headerRight: () => (
            <Pressable onPress={logout} style={{ marginRight: 12 }}>
              <Text>Logout</Text>
            </Pressable>
          ),
        }}
      />
    </Stack.Navigator>
  );
}
