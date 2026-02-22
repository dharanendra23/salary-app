package com.salaryapp.attendance;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public class AttendanceDtos {
    public record MarkAttendanceRequest(@NotNull AttendanceStatus status) {}

    public record DayAttendance(
            int day,
            AttendanceStatus status
    ) {}

    public record MonthlyAttendanceSummary(
            String employeeId,
            int year,
            int month,
            int presentDays,
            int absentDays,
            int halfDays
    ) {}

    public record MonthlyAttendanceCalendar(
            String employeeId,
            int year,
            int month,
            List<DayAttendance> days,
            int presentDays,
            int absentDays,
            int halfDays
    ) {}
}
