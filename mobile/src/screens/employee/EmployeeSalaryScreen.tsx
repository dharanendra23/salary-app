import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import Constants from 'expo-constants';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { AttendanceStatus, LendSummaryResponse, MonthlyAttendanceCalendar, SalaryRun } from '../../types';

export default function EmployeeSalaryScreen() {
  const { auth } = useAuth();
  const token = auth?.token ?? '';
  const [items, setItems] = useState<SalaryRun[]>([]);
  const [lend, setLend] = useState<LendSummaryResponse | null>(null);
  const [attendanceByRunId, setAttendanceByRunId] = useState<Record<string, MonthlyAttendanceCalendar>>({});
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);

  const load = async () => {
    const data = await apiRequest<{ items: SalaryRun[] }>('/api/employee/salary', 'GET', undefined, token);
    setItems(data.items);
    const lendSummary = await apiRequest<LendSummaryResponse>('/api/employee/lend', 'GET', undefined, token);
    setLend(lendSummary);
  };

  useEffect(() => {
    load();
  }, []);

  const download = async (runId: string) => {
    try {
      const baseUrl = Constants.expoConfig?.extra?.apiBaseUrl ?? 'http://localhost:8080';
      const target = `${FileSystem.cacheDirectory}salary-slip-${runId}.pdf`;
      await FileSystem.downloadAsync(`${baseUrl}/api/employee/salary/${runId}/payslip`, target, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await Sharing.shareAsync(target);
    } catch (e) {
      Alert.alert('Download failed', e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const loadAttendance = async (run: SalaryRun) => {
    try {
      const data = await apiRequest<MonthlyAttendanceCalendar>(
        `/api/employee/attendance/${run.year}/${run.month}`,
        'GET',
        undefined,
        token,
      );
      setAttendanceByRunId((prev) => ({ ...prev, [run.id]: data }));
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load attendance');
    }
  };

  const toggleAttendance = async (run: SalaryRun) => {
    if (expandedRunId === run.id) {
      setExpandedRunId(null);
      return;
    }
    if (!attendanceByRunId[run.id]) {
      await loadAttendance(run);
    }
    setExpandedRunId(run.id);
  };

  const statusStyle = (status: AttendanceStatus) => {
    if (status === 'ABSENT') return styles.dayAbsent;
    if (status === 'HALF_DAY') return styles.dayHalf;
    return styles.dayPresent;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Salary History</Text>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.emptyText}>No salary slip available</Text>}
        ListHeaderComponent={lend ? (
          <View style={styles.lendCard}>
            <Text style={styles.cardTitle}>Lend Balance</Text>
            <Text style={styles.final}>Current: {lend.currentBalance}</Text>
            {lend.transactions.map((tx) => (
              <Text key={tx.id} style={styles.lendRow}>
                {tx.date} | {tx.type} | {tx.amount} | {tx.note}
              </Text>
            ))}
          </View>
        ) : null}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.year}-{String(item.month).padStart(2, '0')}</Text>
            <Text>Present: {item.presentDays} | Absent: {item.absentDays} | Half: {item.halfDays}</Text>
            <Text>Per day: {item.perDaySalary}</Text>
            <Text>Base: {item.baseSalary}</Text>
            <Text style={styles.final}>Final: {item.finalSalary}</Text>
            <Text style={styles.status}>Payment Status: {item.paid ? 'Paid' : 'Not Paid'}</Text>
            {(item.adjustments ?? []).map((adj, idx) => (
              <Text key={idx}>- {adj.type} {adj.amount}: {adj.note}</Text>
            ))}
            <Pressable style={styles.secondaryButton} onPress={() => toggleAttendance(item)}>
              <Text style={styles.secondaryButtonText}>
                {expandedRunId === item.id ? 'Hide Attendance Calendar' : 'View Attendance Calendar'}
              </Text>
            </Pressable>
            {expandedRunId === item.id && attendanceByRunId[item.id] && (
              <View style={styles.calendarContainer}>
                <Text style={styles.summary}>
                  Present: {attendanceByRunId[item.id].presentDays} | Absent: {attendanceByRunId[item.id].absentDays} | Half: {attendanceByRunId[item.id].halfDays}
                </Text>
                <FlatList
                  data={attendanceByRunId[item.id].days}
                  keyExtractor={(day) => `${item.id}-${day.day}`}
                  numColumns={7}
                  scrollEnabled={false}
                  renderItem={({ item: day }) => (
                    <View style={[styles.dayCell, statusStyle(day.status)]}>
                      <Text style={styles.dayWeekday}>
                        {new Date(item.year, item.month - 1, day.day).toLocaleDateString('en-US', { weekday: 'short' })}
                      </Text>
                      <Text style={styles.dayNumber}>{day.day}</Text>
                      <Text style={styles.dayStatus}>
                        {day.status === 'HALF_DAY' ? 'H' : day.status === 'ABSENT' ? 'A' : 'P'}
                      </Text>
                    </View>
                  )}
                />
              </View>
            )}
            <Pressable style={styles.button} onPress={() => download(item.id)}>
              <Text style={styles.buttonText}>Download Payslip</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  card: { borderWidth: 1, borderColor: '#dfe3eb', borderRadius: 12, padding: 12, marginBottom: 10 },
  lendCard: { borderWidth: 1, borderColor: '#dfe3eb', borderRadius: 12, padding: 12, marginBottom: 10, backgroundColor: '#f8fbff' },
  cardTitle: { fontWeight: '700', fontSize: 16, marginBottom: 4 },
  final: { marginTop: 4, fontWeight: '700' },
  status: { marginTop: 4, color: '#333', fontWeight: '600' },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#666', fontSize: 16 },
  lendRow: { color: '#333' },
  secondaryButton: { marginTop: 8, backgroundColor: '#e9eef9', borderRadius: 10, padding: 10 },
  secondaryButtonText: { color: '#13315c', textAlign: 'center', fontWeight: '700' },
  button: { marginTop: 8, backgroundColor: '#0f62fe', borderRadius: 10, padding: 10 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: '700' },
  calendarContainer: { marginTop: 10, borderWidth: 1, borderColor: '#d5dbe8', borderRadius: 10, padding: 8 },
  summary: { marginBottom: 8, color: '#444' },
  dayCell: { width: '13.7%', aspectRatio: 1, borderRadius: 8, margin: '0.3%', alignItems: 'center', justifyContent: 'center' },
  dayPresent: { backgroundColor: '#e8f5e9' },
  dayAbsent: { backgroundColor: '#ffebee' },
  dayHalf: { backgroundColor: '#fff8e1' },
  dayWeekday: { fontSize: 9, color: '#444' },
  dayNumber: { fontWeight: '700', fontSize: 12 },
  dayStatus: { fontSize: 11, color: '#333' },
});
