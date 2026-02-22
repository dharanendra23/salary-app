package com.salaryapp.employee;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class EmployeeDtos {
    public record CreateEmployeeRequest(
            @NotBlank String name,
            @NotBlank String username,
            @NotBlank String password,
            @NotNull @DecimalMin("0.0") BigDecimal perDaySalary,
            @NotNull @DecimalMin("0.0") BigDecimal initialLendBalance
    ) {}

    public record UpdateSalaryRequest(
            @NotNull @DecimalMin("0.0") BigDecimal perDaySalary
    ) {}
}
