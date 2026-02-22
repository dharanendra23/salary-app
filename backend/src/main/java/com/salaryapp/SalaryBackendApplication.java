package com.salaryapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SalaryBackendApplication {
    public static void main(String[] args) {
        SpringApplication.run(SalaryBackendApplication.class, args);
    }
}
