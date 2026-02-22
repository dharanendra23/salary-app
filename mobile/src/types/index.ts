export type Role = 'ADMIN' | 'EMPLOYEE';

export interface LoginResponse {
  token: string;
  role: Role;
  username: string;
  employeeId?: string;
}

export interface Employee {
  id: string;
  name: string;
  perDaySalary: number;
  initialLendBalance: number;
  active: boolean;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY';

export interface DayAttendance {
  day: number;
  status: AttendanceStatus;
}

export interface MonthlyAttendanceCalendar {
  employeeId: string;
  year: number;
  month: number;
  days: DayAttendance[];
  presentDays: number;
  absentDays: number;
  halfDays: number;
}

export type AdjustmentType = 'ADD' | 'SUBTRACT';

export interface SalaryAdjustment {
  type: AdjustmentType;
  amount: number;
  note: string;
  createdAt: string;
}

export interface SalaryRun {
  id: string;
  employeeId: string;
  year: number;
  month: number;
  perDaySalary: number;
  presentDays: number;
  absentDays: number;
  halfDays: number;
  baseSalary: number;
  finalSalary: number;
  adjustments: SalaryAdjustment[];
  paid: boolean;
  paidAt?: string | null;
}

export type LendTransactionType = 'LEND' | 'REPAY';

export interface LendTransaction {
  id: string;
  employeeId: string;
  date: string;
  type: LendTransactionType;
  amount: number;
  note: string;
  createdAt: string;
}

export interface LendSummaryResponse {
  employeeId: string;
  initialBalance: number;
  currentBalance: number;
  transactions: LendTransaction[];
}
