package com.salaryapp.salary;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import com.salaryapp.attendance.AttendanceService;
import com.salaryapp.employee.Employee;
import com.salaryapp.employee.EmployeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
@RequiredArgsConstructor
public class SalaryCalculationService {
    private static final String SALARY_RUNS = "salaryRuns";

    private final Firestore firestore;
    private final EmployeeService employeeService;
    private final AttendanceService attendanceService;

    public List<SalaryRun> calculateForMonth(int year, int month) {
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        return calculateForMonth(year, month, daysInMonth);
    }

    public List<SalaryRun> calculateForMonth(int year, int month, Integer upToDay) {
        return calculateForMonth(year, month, upToDay, false);
    }

    public List<SalaryRun> calculateForMonth(int year, int month, Integer upToDay, Boolean fullMonth) {
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        boolean fullMonthFlag = Boolean.TRUE.equals(fullMonth);
        int effectiveUpToDay = resolveEffectiveUpToDay(year, month, upToDay, daysInMonth, fullMonthFlag);
        List<Employee> employees = employeeService.list();
        List<SalaryRun> result = new ArrayList<>();
        for (Employee employee : employees) {
            if (!employee.isActive()) continue;
            SalaryRun run = calculateSingleEmployee(employee, year, month, effectiveUpToDay, fullMonthFlag);
            result.add(run);
        }
        return result;
    }

    public SalaryRun calculateForEmployee(String employeeId, int year, int month, Integer upToDay) {
        return calculateForEmployee(employeeId, year, month, upToDay, false);
    }

    public SalaryRun calculateForEmployee(String employeeId, int year, int month, Integer upToDay, Boolean fullMonth) {
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        boolean fullMonthFlag = Boolean.TRUE.equals(fullMonth);
        int effectiveUpToDay = resolveEffectiveUpToDay(year, month, upToDay, daysInMonth, fullMonthFlag);
        Employee employee = employeeService.getById(employeeId);
        return calculateSingleEmployee(employee, year, month, effectiveUpToDay, fullMonthFlag);
    }

    public SalaryRun calculateSingleEmployee(Employee employee, int year, int month) {
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        return calculateSingleEmployee(employee, year, month, daysInMonth);
    }

    public SalaryRun calculateSingleEmployee(Employee employee, int year, int month, int upToDay) {
        return calculateSingleEmployee(employee, year, month, upToDay, false);
    }

    public SalaryRun calculateSingleEmployee(Employee employee, int year, int month, int upToDay, boolean fullMonth) {
        try {
            int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
            int effectiveUpToDay = Math.max(1, Math.min(upToDay, daysInMonth));

            String id = runId(employee.getId(), year, month);
            SalaryRun existing = getOptionalById(id).orElse(null);
            int paidThroughDay = existing == null ? 0 : existing.getPaidThroughDay();
            int calculatedFromDay = Math.min(paidThroughDay + 1, effectiveUpToDay);
            int calculatedToDay = effectiveUpToDay;

            var summary = attendanceService.summarizeRange(
                    employee.getId(),
                    year,
                    month,
                    calculatedFromDay,
                    calculatedToDay
            );
            BigDecimal base = employee.getPerDaySalary()
                    .multiply(BigDecimal.valueOf(summary.presentDays()))
                    .add(employee.getPerDaySalary()
                            .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(summary.halfDays())));

            boolean lockedForEmployee = shouldAutoLockForEmployeeView(year, month, calculatedToDay, fullMonth);
            SalaryRun run = SalaryRun.builder()
                    .id(id)
                    .employeeId(employee.getId())
                    .year(year)
                    .month(month)
                    .calculatedFromDay(calculatedFromDay)
                    .calculatedToDay(calculatedToDay)
                    .paidThroughDay(paidThroughDay)
                    .perDaySalary(employee.getPerDaySalary())
                    .presentDays(summary.presentDays())
                    .absentDays(summary.absentDays())
                    .halfDays(summary.halfDays())
                    .baseSalary(base)
                    .finalSalary(base)
                    .paid(false)
                    .visibleToEmployee(lockedForEmployee)
                    .paidAt(null)
                    .generatedAt(Instant.now())
                    .adjustments(new ArrayList<>())
                    .build();

            // Persist current draft for admin actions (adjustments/mark paid).
            save(run);
            return run;
        } catch (Exception e) {
            throw new RuntimeException("Unable to calculate salary", e);
        }
    }

    public SalaryRun addAdjustment(String salaryRunId, SalaryDtos.AdjustmentRequest request) {
        SalaryRun run = getById(salaryRunId);
        SalaryAdjustment adjustment = SalaryAdjustment.builder()
                .type(request.type())
                .amount(request.amount())
                .note(request.note())
                .createdAt(Instant.now())
                .build();
        run.getAdjustments().add(adjustment);

        BigDecimal signed = adjustment.getType() == AdjustmentType.ADD
                ? adjustment.getAmount()
                : adjustment.getAmount().negate();

        run.setFinalSalary(run.getFinalSalary().add(signed));
        save(run);
        return run;
    }

    public SalaryRun setPaidStatus(String salaryRunId, boolean paid) {
        SalaryRun run = getById(salaryRunId);
        if (paid) {
            int daysInMonth = YearMonth.of(run.getYear(), run.getMonth()).lengthOfMonth();
            int newPaidThroughDay = Math.max(run.getPaidThroughDay(), run.getCalculatedToDay());
            run.setPaidThroughDay(Math.min(newPaidThroughDay, daysInMonth));
            run.setVisibleToEmployee(true);
            run.setPaidAt(Instant.now());
            run.setPaid(run.getPaidThroughDay() >= daysInMonth);
        } else {
            run.setPaid(false);
            run.setPaidAt(null);
        }
        save(run);
        return run;
    }

    public List<SalaryRun> listByMonth(int year, int month) {
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(SALARY_RUNS)
                    .whereEqualTo("year", year)
                    .whereEqualTo("month", month)
                    .get().get().getDocuments();
            List<SalaryRun> items = new ArrayList<>();
            for (QueryDocumentSnapshot doc : docs) {
                items.add(mapDoc(doc.getId(), doc.getData()));
            }
            return items;
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch salaries", e);
        }
    }

    public List<SalaryRun> listByEmployee(String employeeId) {
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(SALARY_RUNS)
                    .whereEqualTo("employeeId", employeeId)
                    .orderBy("generatedAt")
                    .get().get().getDocuments();
            List<SalaryRun> items = new ArrayList<>();
            for (QueryDocumentSnapshot doc : docs) {
                SalaryRun run = mapDoc(doc.getId(), doc.getData());
                if (run.isVisibleToEmployee() || run.isPaid()) {
                    items.add(run);
                }
            }
            return items;
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch salary history", e);
        }
    }

    public SalaryRun getById(String salaryRunId) {
        try {
            var doc = firestore.collection(SALARY_RUNS).document(salaryRunId).get().get();
            if (!doc.exists()) throw new RuntimeException("Salary run not found");
            return mapDoc(doc.getId(), Objects.requireNonNull(doc.getData()));
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch salary run", e);
        }
    }

    private Optional<SalaryRun> getOptionalById(String salaryRunId) {
        try {
            var doc = firestore.collection(SALARY_RUNS).document(salaryRunId).get().get();
            if (!doc.exists()) {
                return Optional.empty();
            }
            return Optional.of(mapDoc(doc.getId(), Objects.requireNonNull(doc.getData())));
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch salary run", e);
        }
    }

    private void save(SalaryRun run) {
        try {
            List<Map<String, Object>> adjustments = new ArrayList<>();
            for (SalaryAdjustment adjustment : run.getAdjustments()) {
                adjustments.add(Map.of(
                        "type", adjustment.getType().name(),
                        "amount", adjustment.getAmount().doubleValue(),
                        "note", adjustment.getNote(),
                        "createdAt", adjustment.getCreatedAt().toString()
                ));
            }

            Map<String, Object> payload = new HashMap<>();
            payload.put("employeeId", run.getEmployeeId());
            payload.put("year", run.getYear());
            payload.put("month", run.getMonth());
            payload.put("calculatedFromDay", run.getCalculatedFromDay());
            payload.put("calculatedToDay", run.getCalculatedToDay());
            payload.put("paidThroughDay", run.getPaidThroughDay());
            payload.put("perDaySalary", run.getPerDaySalary().doubleValue());
            payload.put("presentDays", run.getPresentDays());
            payload.put("absentDays", run.getAbsentDays());
            payload.put("halfDays", run.getHalfDays());
            payload.put("baseSalary", run.getBaseSalary().doubleValue());
            payload.put("finalSalary", run.getFinalSalary().doubleValue());
            payload.put("adjustments", adjustments);
            payload.put("paid", run.isPaid());
            payload.put("visibleToEmployee", run.isVisibleToEmployee());
            payload.put("paidAt", run.getPaidAt() == null ? null : run.getPaidAt().toString());
            payload.put("generatedAt", run.getGeneratedAt().toString());

            firestore.collection(SALARY_RUNS).document(run.getId()).set(payload).get();
        } catch (Exception e) {
            throw new RuntimeException("Unable to save salary run", e);
        }
    }

    @SuppressWarnings("unchecked")
    private SalaryRun mapDoc(String id, Map<String, Object> data) {
        List<SalaryAdjustment> adjustments = new ArrayList<>();
        List<Map<String, Object>> raw = (List<Map<String, Object>>) data.getOrDefault("adjustments", List.of());
        for (Map<String, Object> item : raw) {
            adjustments.add(SalaryAdjustment.builder()
                    .type(AdjustmentType.valueOf((String) item.get("type")))
                    .amount(BigDecimal.valueOf((Double) item.get("amount")))
                    .note((String) item.get("note"))
                    .createdAt(Instant.parse((String) item.get("createdAt")))
                    .build());
        }

        return SalaryRun.builder()
                .id(id)
                .employeeId((String) data.get("employeeId"))
                .year(((Number) data.get("year")).intValue())
                .month(((Number) data.get("month")).intValue())
                .calculatedFromDay(((Number) data.getOrDefault("calculatedFromDay", 1)).intValue())
                .calculatedToDay(((Number) data.getOrDefault("calculatedToDay", 0)).intValue())
                .paidThroughDay(((Number) data.getOrDefault("paidThroughDay", 0)).intValue())
                .perDaySalary(BigDecimal.valueOf((Double) data.get("perDaySalary")))
                .presentDays(((Number) data.get("presentDays")).intValue())
                .absentDays(((Number) data.get("absentDays")).intValue())
                .halfDays(((Number) data.get("halfDays")).intValue())
                .baseSalary(BigDecimal.valueOf((Double) data.get("baseSalary")))
                .adjustments(adjustments)
                .finalSalary(BigDecimal.valueOf((Double) data.get("finalSalary")))
                .paid(Boolean.TRUE.equals(data.get("paid")))
                .visibleToEmployee(Boolean.TRUE.equals(data.getOrDefault("visibleToEmployee", data.get("paid"))))
                .paidAt(data.get("paidAt") == null ? null : Instant.parse((String) data.get("paidAt")))
                .generatedAt(Instant.parse((String) data.get("generatedAt")))
                .build();
    }

    public String runId(String employeeId, int year, int month) {
        return employeeId + "_" + year + String.format("%02d", month);
    }

    private int resolveEffectiveUpToDay(int year, int month, Integer requestedUpToDay, int daysInMonth, boolean fullMonth) {
        if (fullMonth) {
            return daysInMonth;
        }
        int defaultUpToDay;
        LocalDate today = LocalDate.now();
        if (today.getYear() == year && today.getMonthValue() == month) {
            defaultUpToDay = today.getDayOfMonth();
        } else {
            defaultUpToDay = daysInMonth;
        }

        int candidate = requestedUpToDay == null ? defaultUpToDay : requestedUpToDay;
        return Math.max(1, Math.min(candidate, daysInMonth));
    }

    private boolean shouldAutoLockForEmployeeView(int year, int month, int calculatedToDay, boolean fullMonth) {
        if (!fullMonth) {
            return false;
        }
        int daysInMonth = YearMonth.of(year, month).lengthOfMonth();
        if (calculatedToDay != daysInMonth) {
            return false;
        }
        LocalDate today = LocalDate.now();
        return today.getYear() == year && today.getMonthValue() == month && today.getDayOfMonth() == daysInMonth;
    }
}
