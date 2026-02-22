package com.salaryapp.notification;

import com.salaryapp.salary.SalaryCalculationService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
@RequiredArgsConstructor
public class MonthlySalaryScheduler {
    private final SalaryCalculationService salaryCalculationService;
    private final NotificationService notificationService;

    @Scheduled(cron = "${app.salary.cron}")
    public void calculateOnMonthEnd() {
        LocalDate today = LocalDate.now();
        if (today.getDayOfMonth() != today.lengthOfMonth()) {
            return;
        }
        int year = today.getYear();
        int month = today.getMonthValue();
        salaryCalculationService.calculateForMonth(year, month);
        notificationService.notifyAdminsSalaryCalculated(year, month);
    }
}
