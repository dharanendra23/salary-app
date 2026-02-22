package com.salaryapp.employee;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class EmployeeController {
    private final EmployeeService employeeService;

    @PostMapping("/api/admin/employees")
    public ResponseEntity<Employee> createEmployee(@Valid @RequestBody EmployeeDtos.CreateEmployeeRequest request) {
        return ResponseEntity.ok(employeeService.create(request));
    }

    @GetMapping("/api/admin/employees")
    public ResponseEntity<List<Employee>> listEmployees() {
        return ResponseEntity.ok(employeeService.list());
    }

    @PutMapping("/api/admin/employees/{employeeId}/salary")
    public ResponseEntity<Void> updateSalary(@PathVariable String employeeId,
                                             @Valid @RequestBody EmployeeDtos.UpdateSalaryRequest request) {
        employeeService.updateSalary(employeeId, request.perDaySalary());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/admin/employees/{employeeId}")
    public ResponseEntity<Void> deleteEmployee(@PathVariable String employeeId) {
        employeeService.delete(employeeId);
        return ResponseEntity.noContent().build();
    }
}
