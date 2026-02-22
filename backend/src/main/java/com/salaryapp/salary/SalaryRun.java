package com.salaryapp.salary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalaryRun {
    private String id;
    private String employeeId;
    private int year;
    private int month;
    private int calculatedFromDay;
    private int calculatedToDay;
    private int paidThroughDay;
    private BigDecimal perDaySalary;
    private int presentDays;
    private int absentDays;
    private int halfDays;
    private BigDecimal baseSalary;
    @Builder.Default
    private List<SalaryAdjustment> adjustments = new ArrayList<>();
    private BigDecimal finalSalary;
    private boolean paid;
    private boolean visibleToEmployee;
    private Instant paidAt;
    private Instant generatedAt;
}
