package com.salaryapp.lend;

import com.salaryapp.auth.UserAccount;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class LendController {
    private final LendService lendService;

    @GetMapping("/api/admin/employees/{employeeId}/lend")
    public ResponseEntity<LendDtos.LendSummaryResponse> adminSummary(@PathVariable String employeeId) {
        return ResponseEntity.ok(lendService.summary(employeeId));
    }

    @PostMapping("/api/admin/employees/{employeeId}/lend")
    public ResponseEntity<LendTransaction> addTransaction(@PathVariable String employeeId,
                                                          @Valid @RequestBody LendDtos.AddLendTransactionRequest request) {
        return ResponseEntity.ok(lendService.addTransaction(employeeId, request));
    }

    @GetMapping("/api/employee/lend")
    public ResponseEntity<LendDtos.LendSummaryResponse> employeeSummary(Authentication authentication) {
        UserAccount user = (UserAccount) authentication.getPrincipal();
        return ResponseEntity.ok(lendService.summary(user.getEmployeeId()));
    }
}
