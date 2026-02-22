import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AdminEmployeeListScreen from '../screens/admin/AdminEmployeeListScreen';
import AdminEmployeeDetailScreen from '../screens/admin/AdminEmployeeDetailScreen';

const Stack = createNativeStackNavigator();

export default function AdminEmployeesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="EmployeeList" component={AdminEmployeeListScreen} options={{ title: 'Employees' }} />
      <Stack.Screen name="EmployeeDetail" component={AdminEmployeeDetailScreen} options={{ title: 'Employee Details' }} />
    </Stack.Navigator>
  );
}
