package com.salaryapp.salary;

import com.salaryapp.auth.UserAccount;
import com.salaryapp.employee.EmployeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class SalaryController {
    private final SalaryCalculationService salaryCalculationService;
    private final PayslipPdfService payslipPdfService;
    private final EmployeeService employeeService;

    @PostMapping("/api/admin/salary/calculate")
    public ResponseEntity<List<SalaryRun>> calculate(@Valid @RequestBody SalaryDtos.CalculateSalaryRequest request) {
        return ResponseEntity.ok(
                salaryCalculationService.calculateForMonth(request.year(), request.month(), request.upToDay(), request.fullMonth())
        );
    }

    @PostMapping("/api/admin/salary/calculate/{employeeId}")
    public ResponseEntity<SalaryRun> calculateForEmployee(@PathVariable String employeeId,
                                                          @Valid @RequestBody SalaryDtos.CalculateSalaryRequest request) {
        return ResponseEntity.ok(
                salaryCalculationService.calculateForEmployee(
                        employeeId, request.year(), request.month(), request.upToDay(), request.fullMonth()
                )
        );
    }

    @PostMapping("/api/admin/salary/{salaryRunId}/adjustments")
    public ResponseEntity<SalaryRun> addAdjustment(@PathVariable String salaryRunId,
                                                   @Valid @RequestBody SalaryDtos.AdjustmentRequest request) {
        return ResponseEntity.ok(salaryCalculationService.addAdjustment(salaryRunId, request));
    }

    @PutMapping("/api/admin/salary/{salaryRunId}/paid")
    public ResponseEntity<SalaryRun> setPaidStatus(@PathVariable String salaryRunId,
                                                   @RequestBody SalaryDtos.MarkPaidRequest request) {
        return ResponseEntity.ok(salaryCalculationService.setPaidStatus(salaryRunId, request.paid()));
    }

    @GetMapping("/api/admin/salary")
    public ResponseEntity<SalaryDtos.SalaryListResponse> listByMonth(@RequestParam int year, @RequestParam int month) {
        return ResponseEntity.ok(new SalaryDtos.SalaryListResponse(salaryCalculationService.listByMonth(year, month)));
    }

    @GetMapping("/api/admin/salary/{salaryRunId}")
    public ResponseEntity<SalaryRun> getById(@PathVariable String salaryRunId) {
        return ResponseEntity.ok(salaryCalculationService.getById(salaryRunId));
    }

    @GetMapping("/api/employee/salary")
    public ResponseEntity<SalaryDtos.SalaryListResponse> mySalary(Authentication authentication) {
        UserAccount user = (UserAccount) authentication.getPrincipal();
        return ResponseEntity.ok(new SalaryDtos.SalaryListResponse(salaryCalculationService.listByEmployee(user.getEmployeeId())));
    }

    @GetMapping("/api/employee/salary/{salaryRunId}")
    public ResponseEntity<SalaryRun> mySalaryDetail(@PathVariable String salaryRunId, Authentication authentication) {
        UserAccount user = (UserAccount) authentication.getPrincipal();
        SalaryRun run = salaryCalculationService.getById(salaryRunId);
        if (!run.getEmployeeId().equals(user.getEmployeeId()) || !run.isVisibleToEmployee()) {
            return ResponseEntity.status(403).build();
        }
        return ResponseEntity.ok(run);
    }

    @GetMapping("/api/employee/salary/{salaryRunId}/payslip")
    public ResponseEntity<byte[]> downloadPayslip(@PathVariable String salaryRunId, Authentication authentication) {
        UserAccount user = (UserAccount) authentication.getPrincipal();
        SalaryRun run = salaryCalculationService.getById(salaryRunId);
        if (!run.getEmployeeId().equals(user.getEmployeeId()) || !run.isVisibleToEmployee()) {
            return ResponseEntity.status(403).build();
        }

        String employeeName = employeeService.getById(user.getEmployeeId()).getName();
        byte[] pdf = payslipPdfService.buildPdf(employeeName, run);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename("salary-slip-" + salaryRunId + ".pdf").build());

        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
