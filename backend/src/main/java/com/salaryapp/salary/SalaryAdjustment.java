package com.salaryapp.salary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SalaryAdjustment {
    private AdjustmentType type;
    private BigDecimal amount;
    private String note;
    private Instant createdAt;
}
