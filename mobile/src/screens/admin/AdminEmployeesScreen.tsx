import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function AdminEmployeesScreen() {
  const { auth } = useAuth();
  const token = auth?.token ?? '';
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [salary, setSalary] = useState('500');
  const [initialLendBalance, setInitialLendBalance] = useState('0');

  const createEmployee = async () => {
    try {
      await apiRequest('/api/admin/employees', 'POST', {
        name,
        username,
        password,
        perDaySalary: Number(salary),
        initialLendBalance: Number(initialLendBalance),
      }, token);
      setName('');
      setUsername('');
      setPassword('');
      setSalary('500');
      setInitialLendBalance('0');
      Alert.alert('Success', 'Employee created.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.header}>Create Employee</Text>
        <TextInput style={styles.input} placeholder="Name" placeholderTextColor="#6b7280" value={name} onChangeText={setName} />
        <TextInput style={styles.input} placeholder="Username" placeholderTextColor="#6b7280" value={username} onChangeText={setUsername} autoCapitalize="none" />
        <View style={styles.passwordRow}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            placeholderTextColor="#6b7280"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <Pressable style={styles.eyeButton} onPress={() => setShowPassword((prev) => !prev)}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#111" />
          </Pressable>
        </View>
        <TextInput style={styles.input} placeholder="Per day salary" placeholderTextColor="#6b7280" value={salary} onChangeText={setSalary} keyboardType="decimal-pad" />
        <TextInput
          style={styles.input}
          placeholder="Initial lend balance"
          placeholderTextColor="#6b7280"
          value={initialLendBalance}
          onChangeText={setInitialLendBalance}
          keyboardType="decimal-pad"
        />
        <Pressable style={styles.button} onPress={createEmployee}><Text style={styles.buttonText}>Add Employee</Text></Pressable>
        <Text style={styles.note}>Use the Employees tab to manage attendance, salary, and lend balance.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { padding: 16, paddingBottom: 32 },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, marginBottom: 8, color: '#111' },
  passwordRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 10, marginBottom: 8 },
  passwordInput: { flex: 1, padding: 10, color: '#111' },
  eyeButton: { paddingHorizontal: 10, paddingVertical: 8 },
  button: { backgroundColor: '#0f62fe', borderRadius: 10, padding: 12, marginBottom: 12 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
  note: { color: '#555' },
});
