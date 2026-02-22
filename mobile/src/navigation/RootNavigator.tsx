import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import AdminTabs from './AdminTabs';
import EmployeeTabs from './EmployeeTabs';

export default function RootNavigator() {
  const { auth, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!auth ? <LoginScreen /> : auth.role === 'ADMIN' ? <AdminTabs /> : <EmployeeTabs />}
    </NavigationContainer>
  );
}
