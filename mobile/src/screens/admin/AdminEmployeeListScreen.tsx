import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Employee } from '../../types';

export default function AdminEmployeeListScreen() {
  const { auth } = useAuth();
  const token = auth?.token ?? '';
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [visibleSalaryByEmployeeId, setVisibleSalaryByEmployeeId] = useState<Record<string, boolean>>({});

  const loadEmployees = async () => {
    try {
      const data = await apiRequest<Employee[]>('/api/admin/employees', 'GET', undefined, token);
      setEmployees(data);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load employees');
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadEmployees();
    }
  }, [isFocused, token]);

  const toggleSalaryVisible = (employeeId: string) => {
    setVisibleSalaryByEmployeeId((prev) => ({ ...prev, [employeeId]: !prev[employeeId] }));
  };

  const deleteEmployee = async (employeeId: string) => {
    Alert.alert(
      'Delete Employee',
      'Are you sure you want to delete this employee?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRequest(`/api/admin/employees/${employeeId}`, 'DELETE', undefined, token);
              await loadEmployees();
              Alert.alert('Deleted', 'Employee removed successfully.');
            } catch (e) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Failed to delete employee');
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Employees</Text>
      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.emptyText}>No employees to show</Text>}
        renderItem={({ item }) => {
          const salaryVisible = !!visibleSalaryByEmployeeId[item.id];
          return (
            <Pressable
              style={styles.employeeCard}
              onPress={() => navigation.navigate('EmployeeDetail', { employeeId: item.id, employeeName: item.name })}>
              <Text style={styles.employeeName}>{item.name}</Text>
              <Text>ID: {item.id}</Text>
              <View style={styles.salaryRow}>
                <Text>Per day salary: {salaryVisible ? item.perDaySalary : '***'}</Text>
                <Pressable style={styles.eyeButton} onPress={() => toggleSalaryVisible(item.id)}>
                  <Ionicons name={salaryVisible ? 'eye-off-outline' : 'eye-outline'} size={20} color="#111" />
                </Pressable>
              </View>
              <Pressable style={styles.deleteButton} onPress={() => deleteEmployee(item.id)}>
                <Text style={styles.deleteButtonText}>Delete Employee</Text>
              </Pressable>
              <Text style={styles.tapHint}>Tap card to open employee details</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  employeeCard: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, marginBottom: 10 },
  employeeName: { fontSize: 16, fontWeight: '700' },
  salaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  eyeButton: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#ddd' },
  deleteButton: { marginTop: 10, backgroundColor: '#ffe8e8', borderRadius: 8, padding: 8 },
  deleteButtonText: { color: '#b42318', textAlign: 'center', fontWeight: '700' },
  tapHint: { marginTop: 8, color: '#555' },
  emptyText: { marginTop: 20, textAlign: 'center', color: '#666', fontSize: 16 },
});
