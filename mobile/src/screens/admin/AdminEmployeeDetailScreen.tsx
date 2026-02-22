import React, { useEffect, useState } from 'react';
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
import { useRoute } from '@react-navigation/native';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  AttendanceStatus,
  LendSummaryResponse,
  LendTransactionType,
  MonthlyAttendanceCalendar,
  SalaryRun,
} from '../../types';

const attendanceStatuses: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'HALF_DAY'];

type Panel = 'ATTENDANCE' | 'SALARY' | 'LEND';

export default function AdminEmployeeDetailScreen() {
  const route = useRoute<any>();
  const employeeId: string = route.params?.employeeId;
  const employeeName: string = route.params?.employeeName ?? 'Employee';

  const { auth } = useAuth();
  const token = auth?.token ?? '';

  const [panel, setPanel] = useState<Panel>('ATTENDANCE');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));

  const [attendanceDay, setAttendanceDay] = useState(String(new Date().getDate()));
  const [attendanceCalendar, setAttendanceCalendar] = useState<MonthlyAttendanceCalendar | null>(null);

  const [salaryRun, setSalaryRun] = useState<SalaryRun | null>(null);
  const [adjAmount, setAdjAmount] = useState('0');
  const [adjNote, setAdjNote] = useState('');

  const [lend, setLend] = useState<LendSummaryResponse | null>(null);
  const [lendType, setLendType] = useState<LendTransactionType>('LEND');
  const [lendDate, setLendDate] = useState(new Date().toISOString().slice(0, 10));
  const [lendAmount, setLendAmount] = useState('0');
  const [lendNote, setLendNote] = useState('');

  const loadAttendance = async () => {
    try {
      const data = await apiRequest<MonthlyAttendanceCalendar>(
        `/api/admin/attendance/${employeeId}/${year}/${month}`,
        'GET',
        undefined,
        token,
      );
      setAttendanceCalendar(data);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load attendance');
    }
  };

  const markAttendance = async (status: AttendanceStatus) => {
    try {
      await apiRequest(
        `/api/admin/attendance/${employeeId}/${year}/${month}/${attendanceDay}`,
        'PUT',
        { status },
        token,
      );
      await loadAttendance();
      Alert.alert('Updated', `Marked ${status}`);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to mark attendance');
    }
  };

  const calculateSalaryTillDate = async () => {
    try {
      const run = await apiRequest<SalaryRun>(
        `/api/admin/salary/calculate/${employeeId}`,
        'POST',
        { year: Number(year), month: Number(month), upToDay: new Date().getDate(), fullMonth: false },
        token,
      );
      setSalaryRun(run);
      Alert.alert('Done', 'Salary calculated till date for selected employee.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to calculate salary');
    }
  };

  const calculateSalaryFullMonth = async () => {
    try {
      const run = await apiRequest<SalaryRun>(
        `/api/admin/salary/calculate/${employeeId}`,
        'POST',
        { year: Number(year), month: Number(month), fullMonth: true },
        token,
      );
      setSalaryRun(run);
      Alert.alert('Done', 'Full month salary calculated for selected employee.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to calculate salary');
    }
  };

  const loadSalary = async () => {
    const runId = `${employeeId}_${year}${String(month).padStart(2, '0')}`;
    try {
      const run = await apiRequest<SalaryRun>(`/api/admin/salary/${runId}`, 'GET', undefined, token);
      setSalaryRun(run);
    } catch {
      setSalaryRun(null);
      Alert.alert('Not found', 'No salary run found for selected employee/month');
    }
  };

  const addAdjustment = async (type: 'ADD' | 'SUBTRACT') => {
    if (!salaryRun) {
      Alert.alert('No salary run', 'Calculate or load salary first.');
      return;
    }
    try {
      const run = await apiRequest<SalaryRun>(
        `/api/admin/salary/${salaryRun.id}/adjustments`,
        'POST',
        { type, amount: Number(adjAmount), note: adjNote },
        token,
      );
      setSalaryRun(run);
      setAdjAmount('0');
      setAdjNote('');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to add adjustment');
    }
  };

  const setSalaryPaidStatus = async (paid: boolean) => {
    if (!salaryRun) {
      Alert.alert('No salary run', 'Calculate or load salary first.');
      return;
    }
    try {
      const run = await apiRequest<SalaryRun>(
        `/api/admin/salary/${salaryRun.id}/paid`,
        'PUT',
        { paid },
        token,
      );
      setSalaryRun(run);
      Alert.alert('Updated', paid ? 'Marked as paid.' : 'Marked as unpaid.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update paid status');
    }
  };

  const loadLend = async () => {
    try {
      const data = await apiRequest<LendSummaryResponse>(
        `/api/admin/employees/${employeeId}/lend`,
        'GET',
        undefined,
        token,
      );
      setLend(data);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to load lend balance');
    }
  };

  const addLendTransaction = async () => {
    try {
      await apiRequest(
        `/api/admin/employees/${employeeId}/lend`,
        'POST',
        { date: lendDate, type: lendType, amount: Number(lendAmount), note: lendNote || (lendType === 'LEND' ? 'Lend' : 'Repay') },
        token,
      );
      setLendAmount('0');
      setLendNote('');
      await loadLend();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to save lend transaction');
    }
  };

  useEffect(() => {
    if (panel === 'ATTENDANCE') loadAttendance();
    if (panel === 'SALARY') loadSalary();
    if (panel === 'LEND') loadLend();
  }, [panel, year, month]);

  const dayStatusStyle = (status: AttendanceStatus) => {
    if (status === 'ABSENT') return styles.dayAbsent;
    if (status === 'HALF_DAY') return styles.dayHalf;
    return styles.dayPresent;
  };

  const weekdayLabel = (day: number) =>
    new Date(Number(year), Number(month) - 1, day).toLocaleDateString('en-US', { weekday: 'short' });

  const attendanceButtonStyle = (status: AttendanceStatus) => {
    if (status === 'ABSENT') return styles.absentButton;
    if (status === 'HALF_DAY') return styles.halfDayButton;
    return styles.presentButton;
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <Text style={styles.header}>{employeeName}</Text>
        <View style={styles.actionsRow}>
          <Pressable style={[styles.actionButton, panel === 'ATTENDANCE' && styles.actionButtonActive]} onPress={() => setPanel('ATTENDANCE')}>
            <Text style={panel === 'ATTENDANCE' ? styles.actionTextActive : styles.actionText}>Attendance</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, panel === 'SALARY' && styles.actionButtonActive]} onPress={() => setPanel('SALARY')}>
            <Text style={panel === 'SALARY' ? styles.actionTextActive : styles.actionText}>Salary</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, panel === 'LEND' && styles.actionButtonActive]} onPress={() => setPanel('LEND')}>
            <Text style={panel === 'LEND' ? styles.actionTextActive : styles.actionText}>Lend Balance</Text>
          </Pressable>
        </View>

        <TextInput style={styles.input} value={year} onChangeText={setYear} placeholder="Year" placeholderTextColor="#6b7280" keyboardType="number-pad" />
        <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="Month" placeholderTextColor="#6b7280" keyboardType="number-pad" />

        {panel === 'ATTENDANCE' && (
          <View>
            <TextInput style={styles.input} value={attendanceDay} onChangeText={setAttendanceDay} placeholder="Day" placeholderTextColor="#6b7280" keyboardType="number-pad" />
            {attendanceStatuses.map((status) => (
              <Pressable key={status} style={attendanceButtonStyle(status)} onPress={() => markAttendance(status)}>
                <Text style={styles.primaryButtonText}>Mark {status}</Text>
              </Pressable>
            ))}
            {attendanceCalendar && (
              <View style={styles.calendarContainer}>
                <Text>Present: {attendanceCalendar.presentDays} | Absent: {attendanceCalendar.absentDays} | Half: {attendanceCalendar.halfDays}</Text>
                <View style={styles.calendarGrid}>
                  {attendanceCalendar.days.map((item) => (
                    <View key={item.day} style={[styles.dayCell, dayStatusStyle(item.status)]}>
                      <Text style={styles.dayWeekday}>{weekdayLabel(item.day)}</Text>
                      <Text style={styles.dayNumber}>{item.day}</Text>
                      <Text style={styles.dayStatus}>{item.status === 'HALF_DAY' ? 'H' : item.status === 'ABSENT' ? 'A' : 'P'}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {panel === 'SALARY' && (
          <View>
            <Pressable style={styles.primaryButton} onPress={calculateSalaryTillDate}>
              <Text style={styles.primaryButtonText}>Calculate Salary Till Date</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={calculateSalaryFullMonth}>
              <Text style={styles.secondaryButtonText}>Calculate Full Month Salary</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={loadSalary}>
              <Text style={styles.secondaryButtonText}>Load Salary</Text>
            </Pressable>
            {salaryRun && (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>{salaryRun.id}</Text>
                <Text>Present: {salaryRun.presentDays} | Absent: {salaryRun.absentDays} | Half: {salaryRun.halfDays}</Text>
                <Text>Base: {salaryRun.baseSalary} | Final: {salaryRun.finalSalary}</Text>
                <Text style={styles.balance}>Status: {salaryRun.paid ? 'Paid' : 'Not Paid'}</Text>
                <View style={styles.row}>
                  <Pressable style={styles.halfButton} onPress={() => setSalaryPaidStatus(true)}>
                    <Text style={styles.primaryButtonText}>Mark Paid</Text>
                  </Pressable>
                  <Pressable style={styles.halfButtonDanger} onPress={() => setSalaryPaidStatus(false)}>
                    <Text style={styles.primaryButtonText}>Mark Unpaid</Text>
                  </Pressable>
                </View>
                <TextInput style={styles.input} value={adjAmount} onChangeText={setAdjAmount} placeholder="Adjustment amount" placeholderTextColor="#6b7280" keyboardType="decimal-pad" />
                <TextInput style={styles.input} value={adjNote} onChangeText={setAdjNote} placeholder="Adjustment note" placeholderTextColor="#6b7280" />
                <View style={styles.row}>
                  <Pressable style={styles.halfButton} onPress={() => addAdjustment('ADD')}><Text style={styles.primaryButtonText}>Add</Text></Pressable>
                  <Pressable style={styles.halfButtonDanger} onPress={() => addAdjustment('SUBTRACT')}><Text style={styles.primaryButtonText}>Subtract</Text></Pressable>
                </View>
              </View>
            )}
          </View>
        )}

        {panel === 'LEND' && (
          <View>
            <Pressable style={styles.secondaryButton} onPress={loadLend}>
              <Text style={styles.secondaryButtonText}>Refresh Lend Balance</Text>
            </Pressable>
            {lend && (
              <View style={styles.infoCard}>
                <Text style={styles.balance}>Current Balance: {lend.currentBalance}</Text>
              </View>
            )}
            <View style={styles.row}>
              <Pressable style={[styles.halfButton, lendType === 'LEND' && styles.activeType]} onPress={() => setLendType('LEND')}>
                <Text style={styles.primaryButtonText}>Lend</Text>
              </Pressable>
              <Pressable style={[styles.halfButtonDanger, lendType === 'REPAY' && styles.activeType]} onPress={() => setLendType('REPAY')}>
                <Text style={styles.primaryButtonText}>Repay</Text>
              </Pressable>
            </View>
            <TextInput style={styles.input} value={lendDate} onChangeText={setLendDate} placeholder="Date (YYYY-MM-DD)" placeholderTextColor="#6b7280" />
            <TextInput style={styles.input} value={lendAmount} onChangeText={setLendAmount} placeholder="Amount" placeholderTextColor="#6b7280" keyboardType="decimal-pad" />
            <TextInput style={styles.input} value={lendNote} onChangeText={setLendNote} placeholder="Note" placeholderTextColor="#6b7280" />
            <Pressable style={styles.primaryButton} onPress={addLendTransaction}>
              <Text style={styles.primaryButtonText}>Save Lend Transaction</Text>
            </Pressable>
            {lend && lend.transactions.map((item) => (
              <View key={item.id} style={styles.txCard}>
                <Text style={styles.infoTitle}>{item.date} - {item.type}</Text>
                <Text>Amount: {item.amount}</Text>
                <Text>Note: {item.note}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  scrollContent: { paddingBottom: 24 },
  header: { fontSize: 22, fontWeight: '700', marginBottom: 10 },
  actionsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  actionButton: { flex: 1, borderWidth: 1, borderColor: '#d6d6d6', borderRadius: 8, padding: 10 },
  actionButtonActive: { borderColor: '#0f62fe', backgroundColor: '#eef4ff' },
  actionText: { textAlign: 'center', color: '#333' },
  actionTextActive: { textAlign: 'center', color: '#0f62fe', fontWeight: '700' },

  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 10, marginBottom: 8, color: '#111' },
  primaryButton: { backgroundColor: '#0f62fe', borderRadius: 10, padding: 12, marginBottom: 8 },
  presentButton: { backgroundColor: '#0f62fe', borderRadius: 10, padding: 12, marginBottom: 8 },
  absentButton: { backgroundColor: '#c62828', borderRadius: 10, padding: 12, marginBottom: 8 },
  halfDayButton: { backgroundColor: '#ef6c00', borderRadius: 10, padding: 12, marginBottom: 8 },
  primaryButtonText: { color: '#fff', textAlign: 'center', fontWeight: '700' },
  secondaryButton: { backgroundColor: '#e9eef9', borderRadius: 10, padding: 12, marginBottom: 8 },
  secondaryButtonText: { color: '#13315c', textAlign: 'center', fontWeight: '700' },

  calendarContainer: { marginTop: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 8 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  dayCell: { width: '13.7%', aspectRatio: 1, borderRadius: 8, margin: '0.3%', alignItems: 'center', justifyContent: 'center' },
  dayPresent: { backgroundColor: '#e8f5e9' },
  dayAbsent: { backgroundColor: '#ffebee' },
  dayHalf: { backgroundColor: '#fff8e1' },
  dayWeekday: { fontSize: 9, color: '#444' },
  dayNumber: { fontWeight: '700', fontSize: 12 },
  dayStatus: { fontSize: 11, color: '#333' },

  infoCard: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 10, marginBottom: 8 },
  infoTitle: { fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  halfButton: { flex: 1, backgroundColor: '#2e7d32', borderRadius: 10, padding: 10 },
  halfButtonDanger: { flex: 1, backgroundColor: '#c62828', borderRadius: 10, padding: 10 },
  activeType: { opacity: 0.9 },
  balance: { marginTop: 4, fontWeight: '700' },
  txCard: { borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10, padding: 10, marginBottom: 8 },
});
