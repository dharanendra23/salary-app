import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Employee, AttendanceStatus, MonthlyAttendanceCalendar } from '../../types';

const statuses: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'HALF_DAY'];

export default function AdminAttendanceScreen() {
  const { auth } = useAuth();
  const token = auth?.token ?? '';
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [day, setDay] = useState(String(new Date().getDate()));
  const [calendar, setCalendar] = useState<MonthlyAttendanceCalendar | null>(null);

  useEffect(() => {
    apiRequest<Employee[]>('/api/admin/employees', 'GET', undefined, token).then((data) => {
      setEmployees(data);
      if (data.length > 0) setSelectedEmployee(data[0].id);
    });
  }, [token]);

  const loadCalendar = async () => {
    if (!selectedEmployee) return;
    try {
      const data = await apiRequest<MonthlyAttendanceCalendar>(
        `/api/admin/attendance/${selectedEmployee}/${year}/${month}`,
        'GET',
        undefined,
        token,
      );
      setCalendar(data);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load attendance calendar');
    }
  };

  useEffect(() => {
    if (!selectedEmployee) return;
    loadCalendar();
  }, [selectedEmployee, year, month]);

  const mark = async (status: AttendanceStatus) => {
    if (!selectedEmployee) {
      Alert.alert('Select employee', 'Please select an employee first.');
      return;
    }
    try {
      await apiRequest(`/api/admin/attendance/${selectedEmployee}/${year}/${month}/${day}`, 'PUT', { status }, token);
      Alert.alert('Updated', `Marked ${status}`);
      await loadCalendar();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
    }
  };

  const statusStyle = (status: AttendanceStatus) => {
    if (status === 'ABSENT') return styles.dayAbsent;
    if (status === 'HALF_DAY') return styles.dayHalf;
    return styles.dayPresent;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Attendance</Text>
      <Text style={styles.sectionTitle}>1) Select Employee</Text>
      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        style={styles.employeeList}
        horizontal
        renderItem={({ item }) => (
          <Pressable
            style={[styles.employeeCard, selectedEmployee === item.id && styles.employeeCardActive]}
            onPress={() => setSelectedEmployee(item.id)}>
            <Text style={styles.employeeName}>{item.name}</Text>
            <Text style={styles.employeeMeta}>ID: {item.id}</Text>
          </Pressable>
        )}
      />
      <Text style={styles.selectedText}>
        Selected: {employees.find((e) => e.id === selectedEmployee)?.name ?? 'None'}
      </Text>

      <Text style={styles.sectionTitle}>2) Mark Attendance</Text>
      <TextInput style={styles.input} value={year} onChangeText={setYear} placeholder="Year" keyboardType="number-pad" />
      <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="Month" keyboardType="number-pad" />
      <Pressable style={styles.altButton} onPress={loadCalendar}>
        <Text style={styles.altButtonText}>Load Monthly Calendar</Text>
      </Pressable>
      <TextInput style={styles.input} value={day} onChangeText={setDay} placeholder="Day" keyboardType="number-pad" />
      {statuses.map((status) => (
        <Pressable key={status} style={styles.button} onPress={() => mark(status)}>
          <Text style={styles.buttonText}>Mark {status}</Text>
        </Pressable>
      ))}
      {calendar && (
        <View style={styles.calendarContainer}>
          <Text style={styles.calendarTitle}>
            Calendar {calendar.year}-{String(calendar.month).padStart(2, '0')}
          </Text>
          <Text style={styles.summary}>
            Present: {calendar.presentDays} | Absent: {calendar.absentDays} | Half: {calendar.halfDays}
          </Text>
          <FlatList
            data={calendar.days}
            keyExtractor={(item) => String(item.day)}
            numColumns={7}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={[styles.dayCell, statusStyle(item.status)]}>
                <Text style={styles.dayNumber}>{item.day}</Text>
                <Text style={styles.dayStatus}>
                  {item.status === 'HALF_DAY' ? 'H' : item.status === 'ABSENT' ? 'A' : 'P'}
                </Text>
              </View>
            )}
          />
        </View>
      )}
      <Text style={styles.note}>Default is PRESENT. Use ABSENT or HALF_DAY only when needed.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  sectionTitle: { marginTop: 8, marginBottom: 8, fontWeight: '700', color: '#1a1a1a' },
  employeeList: { maxHeight: 90 },
  employeeCard: { borderWidth: 1, borderColor: '#d6d6d6', borderRadius: 10, padding: 10, marginRight: 8, minWidth: 180 },
  employeeCardActive: { borderColor: '#0f62fe', backgroundColor: '#eef4ff' },
  employeeName: { fontWeight: '700', fontSize: 14 },
  employeeMeta: { color: '#666', marginTop: 4, fontSize: 12 },
  selectedText: { marginTop: 6, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, marginTop: 10 },
  button: { backgroundColor: '#0f62fe', borderRadius: 10, padding: 12, marginTop: 10 },
  altButton: { backgroundColor: '#e9eef9', borderRadius: 10, padding: 12, marginTop: 10 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '600' },
  altButtonText: { color: '#13315c', textAlign: 'center', fontWeight: '700' },
  calendarContainer: { marginTop: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 10 },
  calendarTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  summary: { color: '#444', marginBottom: 8 },
  dayCell: { width: '13.7%', aspectRatio: 1, borderRadius: 8, margin: '0.3%', alignItems: 'center', justifyContent: 'center' },
  dayPresent: { backgroundColor: '#e8f5e9' },
  dayAbsent: { backgroundColor: '#ffebee' },
  dayHalf: { backgroundColor: '#fff8e1' },
  dayNumber: { fontWeight: '700', fontSize: 12 },
  dayStatus: { fontSize: 11, color: '#333' },
  note: { marginTop: 12, color: '#555' },
});
