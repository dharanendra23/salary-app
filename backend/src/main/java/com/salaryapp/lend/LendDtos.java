package com.salaryapp.lend;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class LendDtos {
    public record AddLendTransactionRequest(
            @NotNull LocalDate date,
            @NotNull LendTransactionType type,
            @NotNull @DecimalMin("0.0") BigDecimal amount,
            @NotBlank String note
    ) {}

    public record LendSummaryResponse(
            String employeeId,
            BigDecimal initialBalance,
            BigDecimal currentBalance,
            List<LendTransaction> transactions
    ) {}
}
