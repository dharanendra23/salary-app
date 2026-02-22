import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { LoginResponse } from '../types';

interface AuthState extends LoginResponse {}

interface AuthContextValue {
  auth: AuthState | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEY = 'salary_app_auth';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setAuth(JSON.parse(raw));
      setLoading(false);
    })();
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    auth,
    loading,
    login: async (username: string, password: string) => {
      const response = await apiRequest<LoginResponse>('/api/auth/login', 'POST', { username, password });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(response));
      setAuth(response);
    },
    logout: async () => {
      await AsyncStorage.removeItem(STORAGE_KEY);
      setAuth(null);
    },
  }), [auth, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
