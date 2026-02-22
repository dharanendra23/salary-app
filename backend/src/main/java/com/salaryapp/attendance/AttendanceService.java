package com.salaryapp.attendance;

import com.google.cloud.firestore.Firestore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.YearMonth;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class AttendanceService {
    private static final String ATTENDANCE = "attendance";

    private final Firestore firestore;

    public void markDay(String employeeId, int year, int month, int day, AttendanceStatus status) {
        YearMonth yearMonth = YearMonth.of(year, month);
        if (day < 1 || day > yearMonth.lengthOfMonth()) {
            throw new IllegalArgumentException("Invalid day for month");
        }

        String monthKey = year + String.format("%02d", month);
        String documentId = employeeId + "_" + monthKey;

        try {
            var ref = firestore.collection(ATTENDANCE).document(documentId);
            var snapshot = ref.get().get();
            Map<String, Object> data = snapshot.exists() ? new HashMap<>(Objects.requireNonNull(snapshot.getData())) : new HashMap<>();
            Map<String, String> overrides = (Map<String, String>) data.getOrDefault("overrides", new HashMap<String, String>());

            if (status == AttendanceStatus.PRESENT) {
                overrides.remove(String.valueOf(day));
            } else {
                overrides.put(String.valueOf(day), status.name());
            }

            data.put("employeeId", employeeId);
            data.put("monthKey", monthKey);
            data.put("overrides", overrides);
            ref.set(data).get();
        } catch (Exception e) {
            throw new RuntimeException("Unable to mark attendance", e);
        }
    }

    public AttendanceDtos.MonthlyAttendanceSummary summarize(String employeeId, int year, int month) {
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        return summarize(employeeId, year, month, daysInMonth);
    }

    public AttendanceDtos.MonthlyAttendanceSummary summarize(String employeeId, int year, int month, int upToDay) {
        return summarizeRange(employeeId, year, month, 1, upToDay);
    }

    public AttendanceDtos.MonthlyAttendanceSummary summarizeRange(String employeeId, int year, int month, int fromDay, int toDay) {
        YearMonth yearMonth = YearMonth.of(year, month);
        int daysInMonth = yearMonth.lengthOfMonth();
        int effectiveFromDay = Math.max(1, Math.min(fromDay, daysInMonth));
        int effectiveToDay = Math.max(effectiveFromDay, Math.min(toDay, daysInMonth));
        int absent = 0;
        int half = 0;

        try {
            String monthKey = year + String.format("%02d", month);
            String documentId = employeeId + "_" + monthKey;
            var snapshot = firestore.collection(ATTENDANCE).document(documentId).get().get();
            Map<String, String> overrides = snapshot.exists()
                    ? (Map<String, String>) snapshot.get("overrides")
                    : new HashMap<>();

            if (overrides != null) {
                for (Map.Entry<String, String> entry : overrides.entrySet()) {
                    int day;
                    try {
                        day = Integer.parseInt(entry.getKey());
                    } catch (NumberFormatException ignored) {
                        continue;
                    }
                    if (day < effectiveFromDay || day > effectiveToDay) {
                        continue;
                    }
                    String status = entry.getValue();
                    if (AttendanceStatus.ABSENT.name().equals(status)) absent++;
                    if (AttendanceStatus.HALF_DAY.name().equals(status)) half++;
                }
            }
            int totalDays = effectiveToDay - effectiveFromDay + 1;
            int present = totalDays - absent - half;
            return new AttendanceDtos.MonthlyAttendanceSummary(employeeId, year, month, present, absent, half);
        } catch (Exception e) {
            throw new RuntimeException("Unable to summarize attendance", e);
        }
    }

    public AttendanceDtos.MonthlyAttendanceCalendar getMonthlyCalendar(String employeeId, int year, int month) {
        YearMonth yearMonth = YearMonth.of(year, month);
        int daysInMonth = yearMonth.lengthOfMonth();
        int absent = 0;
        int half = 0;

        try {
            String monthKey = year + String.format("%02d", month);
            String documentId = employeeId + "_" + monthKey;
            var snapshot = firestore.collection(ATTENDANCE).document(documentId).get().get();
            Map<String, String> overrides = snapshot.exists()
                    ? (Map<String, String>) snapshot.get("overrides")
                    : new HashMap<>();

            var days = new java.util.ArrayList<AttendanceDtos.DayAttendance>();
            for (int day = 1; day <= daysInMonth; day++) {
                String statusRaw = overrides != null ? overrides.get(String.valueOf(day)) : null;
                AttendanceStatus status = statusRaw == null
                        ? AttendanceStatus.PRESENT
                        : AttendanceStatus.valueOf(statusRaw);

                if (status == AttendanceStatus.ABSENT) absent++;
                if (status == AttendanceStatus.HALF_DAY) half++;
                days.add(new AttendanceDtos.DayAttendance(day, status));
            }

            int present = daysInMonth - absent - half;
            return new AttendanceDtos.MonthlyAttendanceCalendar(
                    employeeId, year, month, days, present, absent, half
            );
        } catch (Exception e) {
            throw new RuntimeException("Unable to load attendance calendar", e);
        }
    }
}
