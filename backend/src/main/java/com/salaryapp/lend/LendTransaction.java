package com.salaryapp.lend;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LendTransaction {
    private String id;
    private String employeeId;
    private LocalDate date;
    private LendTransactionType type;
    private BigDecimal amount;
    private String note;
    private Instant createdAt;
}
