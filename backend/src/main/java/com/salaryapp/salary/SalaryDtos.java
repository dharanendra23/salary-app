package com.salaryapp.salary;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

public class SalaryDtos {
    public record CalculateSalaryRequest(int year, int month, Integer upToDay, Boolean fullMonth) {}

    public record AdjustmentRequest(
            @NotNull AdjustmentType type,
            @NotNull @DecimalMin("0.0") BigDecimal amount,
            @NotBlank String note
    ) {}

    public record MarkPaidRequest(boolean paid) {}

    public record SalaryListResponse(List<SalaryRun> items) {}
}
