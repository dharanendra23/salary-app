import React, { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function NotificationBootstrap({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.screen === 'salarySummary') {
        Alert.alert('Salary Calculated', `Open admin Salary tab for ${data.year}-${data.month}`);
      }
    });
    return () => sub.remove();
  }, []);

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationBootstrap>
        <StatusBar style="dark" backgroundColor="#ffffff" translucent={false} />
        <RootNavigator />
      </NotificationBootstrap>
    </AuthProvider>
  );
}
