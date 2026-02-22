package com.salaryapp.attendance;

import com.salaryapp.auth.UserAccount;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class AttendanceController {
    private final AttendanceService attendanceService;

    @PutMapping("/api/admin/attendance/{employeeId}/{year}/{month}/{day}")
    public ResponseEntity<Void> markAttendance(@PathVariable String employeeId,
                                               @PathVariable int year,
                                               @PathVariable int month,
                                               @PathVariable int day,
                                               @Valid @RequestBody AttendanceDtos.MarkAttendanceRequest request) {
        attendanceService.markDay(employeeId, year, month, day, request.status());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/admin/attendance/{employeeId}/{year}/{month}")
    public ResponseEntity<AttendanceDtos.MonthlyAttendanceCalendar> adminMonthlyCalendar(@PathVariable String employeeId,
                                                                                         @PathVariable int year,
                                                                                         @PathVariable int month) {
        return ResponseEntity.ok(attendanceService.getMonthlyCalendar(employeeId, year, month));
    }

    @GetMapping("/api/employee/attendance/{year}/{month}")
    public ResponseEntity<AttendanceDtos.MonthlyAttendanceCalendar> employeeMonthlyCalendar(Authentication authentication,
                                                                                            @PathVariable int year,
                                                                                            @PathVariable int month) {
        UserAccount user = (UserAccount) authentication.getPrincipal();
        return ResponseEntity.ok(attendanceService.getMonthlyCalendar(user.getEmployeeId(), year, month));
    }
}
