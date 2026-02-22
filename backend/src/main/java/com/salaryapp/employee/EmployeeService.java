package com.salaryapp.employee;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import com.salaryapp.auth.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class EmployeeService {
    private static final String EMPLOYEES = "employees";
    private static final String USERS = "users";
    private static final String ATTENDANCE = "attendance";
    private static final String SALARY_RUNS = "salaryRuns";
    private static final String LEND_TRANSACTIONS = "lendTransactions";

    private final Firestore firestore;
    private final PasswordEncoder passwordEncoder;

    public Employee create(EmployeeDtos.CreateEmployeeRequest request) {
        try {
            var employeeRef = firestore.collection(EMPLOYEES).document();
            var employee = Employee.builder()
                    .id(employeeRef.getId())
                    .name(request.name())
                    .perDaySalary(request.perDaySalary())
                    .initialLendBalance(request.initialLendBalance())
                    .active(true)
                    .build();

            employeeRef.set(Map.of(
                    "name", employee.getName(),
                    "perDaySalary", employee.getPerDaySalary().doubleValue(),
                    "initialLendBalance", employee.getInitialLendBalance().doubleValue(),
                    "active", employee.isActive()
            )).get();

            firestore.collection(USERS).add(Map.of(
                    "username", request.username(),
                    "passwordHash", passwordEncoder.encode(request.password()),
                    "role", Role.EMPLOYEE.name(),
                    "employeeId", employee.getId()
            )).get();

            return employee;
        } catch (Exception e) {
            throw new RuntimeException("Unable to create employee", e);
        }
    }

    public List<Employee> list() {
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(EMPLOYEES).get().get().getDocuments();
            List<Employee> employees = new ArrayList<>();
            for (QueryDocumentSnapshot doc : docs) {
                employees.add(Employee.builder()
                        .id(doc.getId())
                        .name(doc.getString("name"))
                        .perDaySalary(BigDecimal.valueOf(Objects.requireNonNull(doc.getDouble("perDaySalary"))))
                        .initialLendBalance(BigDecimal.valueOf(doc.getDouble("initialLendBalance") == null ? 0d : doc.getDouble("initialLendBalance")))
                        .active(Boolean.TRUE.equals(doc.getBoolean("active")))
                        .build());
            }
            return employees;
        } catch (Exception e) {
            throw new RuntimeException("Unable to list employees", e);
        }
    }

    public void updateSalary(String employeeId, BigDecimal perDaySalary) {
        try {
            firestore.collection(EMPLOYEES).document(employeeId)
                    .update("perDaySalary", perDaySalary.doubleValue()).get();
        } catch (Exception e) {
            throw new RuntimeException("Unable to update salary", e);
        }
    }

    public Employee getById(String employeeId) {
        try {
            var doc = firestore.collection(EMPLOYEES).document(employeeId).get().get();
            if (!doc.exists()) {
                throw new RuntimeException("Employee not found");
            }
            return Employee.builder()
                    .id(doc.getId())
                    .name(doc.getString("name"))
                    .perDaySalary(BigDecimal.valueOf(Objects.requireNonNull(doc.getDouble("perDaySalary"))))
                    .initialLendBalance(BigDecimal.valueOf(doc.getDouble("initialLendBalance") == null ? 0d : doc.getDouble("initialLendBalance")))
                    .active(Boolean.TRUE.equals(doc.getBoolean("active")))
                    .build();
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch employee", e);
        }
    }

    public void delete(String employeeId) {
        try {
            deleteByEmployeeId(USERS, employeeId);
            deleteByEmployeeId(ATTENDANCE, employeeId);
            deleteByEmployeeId(SALARY_RUNS, employeeId);
            deleteByEmployeeId(LEND_TRANSACTIONS, employeeId);
            firestore.collection(EMPLOYEES).document(employeeId).delete().get();
        } catch (Exception e) {
            throw new RuntimeException("Unable to delete employee", e);
        }
    }

    private void deleteByEmployeeId(String collectionName, String employeeId) throws Exception {
        var docs = firestore.collection(collectionName)
                .whereEqualTo("employeeId", employeeId)
                .get().get().getDocuments();
        for (var doc : docs) {
            doc.getReference().delete().get();
        }
    }
}
