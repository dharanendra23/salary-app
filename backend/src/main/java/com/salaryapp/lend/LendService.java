package com.salaryapp.lend;

import com.google.cloud.firestore.Firestore;
import com.google.cloud.firestore.QueryDocumentSnapshot;
import com.salaryapp.employee.Employee;
import com.salaryapp.employee.EmployeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class LendService {
    private static final String LEND_TRANSACTIONS = "lendTransactions";

    private final Firestore firestore;
    private final EmployeeService employeeService;

    public LendTransaction addTransaction(String employeeId, LendDtos.AddLendTransactionRequest request) {
        employeeService.getById(employeeId);
        try {
            var ref = firestore.collection(LEND_TRANSACTIONS).document();
            LendTransaction tx = LendTransaction.builder()
                    .id(ref.getId())
                    .employeeId(employeeId)
                    .date(request.date())
                    .type(request.type())
                    .amount(request.amount())
                    .note(request.note())
                    .createdAt(Instant.now())
                    .build();

            ref.set(Map.of(
                    "employeeId", tx.getEmployeeId(),
                    "date", tx.getDate().toString(),
                    "type", tx.getType().name(),
                    "amount", tx.getAmount().doubleValue(),
                    "note", tx.getNote(),
                    "createdAt", tx.getCreatedAt().toString()
            )).get();

            return tx;
        } catch (Exception e) {
            throw new RuntimeException("Unable to add lend transaction", e);
        }
    }

    public LendDtos.LendSummaryResponse summary(String employeeId) {
        Employee employee = employeeService.getById(employeeId);
        List<LendTransaction> transactions = listTransactions(employeeId);

        BigDecimal currentBalance = employee.getInitialLendBalance() == null
                ? BigDecimal.ZERO
                : employee.getInitialLendBalance();

        for (LendTransaction tx : transactions) {
            if (tx.getType() == LendTransactionType.LEND) {
                currentBalance = currentBalance.add(tx.getAmount());
            } else {
                currentBalance = currentBalance.subtract(tx.getAmount());
            }
        }

        return new LendDtos.LendSummaryResponse(
                employeeId,
                employee.getInitialLendBalance() == null ? BigDecimal.ZERO : employee.getInitialLendBalance(),
                currentBalance,
                transactions
        );
    }

    private List<LendTransaction> listTransactions(String employeeId) {
        try {
            List<QueryDocumentSnapshot> docs = firestore.collection(LEND_TRANSACTIONS)
                    .whereEqualTo("employeeId", employeeId)
                    .get().get().getDocuments();

            List<LendTransaction> items = new ArrayList<>();
            for (QueryDocumentSnapshot doc : docs) {
                items.add(LendTransaction.builder()
                        .id(doc.getId())
                        .employeeId(doc.getString("employeeId"))
                        .date(java.time.LocalDate.parse(doc.getString("date")))
                        .type(LendTransactionType.valueOf(doc.getString("type")))
                        .amount(BigDecimal.valueOf(doc.getDouble("amount")))
                        .note(doc.getString("note"))
                        .createdAt(Instant.parse(doc.getString("createdAt")))
                        .build());
            }

            items.sort(Comparator.comparing(LendTransaction::getDate).thenComparing(LendTransaction::getCreatedAt));
            return items;
        } catch (Exception e) {
            throw new RuntimeException("Unable to fetch lend transactions", e);
        }
    }
}
