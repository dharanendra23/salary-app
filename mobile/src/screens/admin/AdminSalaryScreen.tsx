import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Employee, SalaryRun } from '../../types';

export default function AdminSalaryScreen() {
  const { auth } = useAuth();
  const token = auth?.token ?? '';
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [items, setItems] = useState<SalaryRun[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [adjAmount, setAdjAmount] = useState('0');
  const [adjNote, setAdjNote] = useState('');

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const data = await apiRequest<Employee[]>('/api/admin/employees', 'GET', undefined, token);
        setEmployees(data);
        if (data.length > 0) {
          setSelectedEmployee(data[0].id);
        }
      } catch {
        setEmployees([]);
      }
    };
    loadEmployees();
  }, [token]);

  const calculate = async () => {
    if (!selectedEmployee) {
      Alert.alert('Select employee', 'Please select an employee first.');
      return;
    }
    const data = await apiRequest<SalaryRun>(
      `/api/admin/salary/calculate/${selectedEmployee}`,
      'POST',
      { year: Number(year), month: Number(month), upToDay: new Date().getDate() },
      token,
    );
    setItems([data]);
    setSelectedId(data.id);
    Alert.alert('Done', 'Salary calculated from day 1 till today');
  };

  const reload = async () => {
    if (!selectedEmployee) {
      Alert.alert('Select employee', 'Please select an employee first.');
      return;
    }
    const runId = `${selectedEmployee}_${year}${String(month).padStart(2, '0')}`;
    try {
      const run = await apiRequest<SalaryRun>(`/api/admin/salary/${runId}`, 'GET', undefined, token);
      setItems([run]);
      setSelectedId(run.id);
    } catch {
      setItems([]);
      setSelectedId('');
      Alert.alert('Not found', 'No salary record found for this employee/month.');
    }
  };

  const addAdjustment = async (type: 'ADD' | 'SUBTRACT') => {
    if (!selectedId) return Alert.alert('Select salary run first');
    await apiRequest(`/api/admin/salary/${selectedId}/adjustments`, 'POST', {
      type,
      amount: Number(adjAmount),
      note: adjNote,
    }, token);
    setAdjAmount('0');
    setAdjNote('');
    await reload();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Salary Calculation</Text>
      <Text style={styles.section}>1) Select Employee</Text>
      <FlatList
        data={employees}
        horizontal
        keyExtractor={(item) => item.id}
        style={styles.employeeList}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.employeeCard, selectedEmployee === item.id && styles.employeeCardActive]}
            onPress={() => {
              setSelectedEmployee(item.id);
              setItems([]);
              setSelectedId('');
            }}>
            <Text style={styles.employeeName}>{item.name}</Text>
            <Text style={styles.employeeMeta}>ID: {item.id}</Text>
          </Pressable>
        )}
      />
      <Text style={styles.selectedText}>
        Selected: {employees.find((e) => e.id === selectedEmployee)?.name ?? 'None'}
      </Text>

      <Text style={styles.section}>2) Calculate/Load</Text>
      <TextInput style={styles.input} value={year} onChangeText={setYear} placeholder="Year" keyboardType="number-pad" />
      <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="Month" keyboardType="number-pad" />
      <Pressable style={styles.button} onPress={calculate}><Text style={styles.buttonText}>Calculate Salary Till Date</Text></Pressable>
      <Pressable style={styles.altButton} onPress={reload}><Text style={styles.altButtonText}>Load Selected Employee Salary</Text></Pressable>

      <Text style={styles.section}>3) Adjustments</Text>
      <Text style={styles.selectedRun}>Selected Salary Run: {selectedId || 'None'}</Text>
      <TextInput style={styles.input} value={adjAmount} onChangeText={setAdjAmount} placeholder="Amount" keyboardType="decimal-pad" />
      <TextInput style={styles.input} value={adjNote} onChangeText={setAdjNote} placeholder="Note" />
      <View style={styles.row}>
        <Pressable style={styles.halfButton} onPress={() => addAdjustment('ADD')}><Text style={styles.buttonText}>Add</Text></Pressable>
        <Pressable style={styles.halfButtonDanger} onPress={() => addAdjustment('SUBTRACT')}><Text style={styles.buttonText}>Subtract</Text></Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable style={[styles.card, item.id === selectedId && styles.cardActive]} onPress={() => setSelectedId(item.id)}>
            <Text style={styles.cardTitle}>{item.id}</Text>
            <Text>Employee: {employees.find((e) => e.id === item.employeeId)?.name ?? item.employeeId}</Text>
            <Text>Present: {item.presentDays} | Absent: {item.absentDays} | Half: {item.halfDays}</Text>
            <Text>Base: {item.baseSalary} | Final: {item.finalSalary}</Text>
            <Text>Adjustments: {item.adjustments?.length ?? 0}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, marginBottom: 8 },
  button: { backgroundColor: '#0f62fe', borderRadius: 10, padding: 12, marginBottom: 8 },
  altButton: { backgroundColor: '#e9eef9', borderRadius: 10, padding: 12, marginBottom: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700' },
  altButtonText: { color: '#13315c', textAlign: 'center', fontWeight: '700' },
  section: { marginTop: 6, marginBottom: 4, fontWeight: '700' },
  employeeList: { maxHeight: 90 },
  employeeCard: { borderWidth: 1, borderColor: '#d6d6d6', borderRadius: 10, padding: 10, marginRight: 8, minWidth: 180 },
  employeeCardActive: { borderColor: '#0f62fe', backgroundColor: '#eef4ff' },
  employeeName: { fontWeight: '700', fontSize: 14 },
  employeeMeta: { color: '#666', marginTop: 4, fontSize: 12 },
  selectedText: { marginTop: 6, color: '#333' },
  selectedRun: { color: '#333', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  halfButton: { flex: 1, backgroundColor: '#2e7d32', borderRadius: 10, padding: 10 },
  halfButtonDanger: { flex: 1, backgroundColor: '#c62828', borderRadius: 10, padding: 10 },
  card: { borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 12, padding: 12, marginBottom: 8 },
  cardActive: { borderColor: '#0f62fe' },
  cardTitle: { fontWeight: '700' },
});
