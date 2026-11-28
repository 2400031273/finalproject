package com.klu.ps042.payment;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/payments")
public class PaymentController {
    @PostMapping
    public ResponseEntity<?> pay(@RequestBody PaymentRequest request) {
        if (request.amount() <= 0) return ResponseEntity.badRequest().body(Map.of("status", "FAILED", "message", "Amount must be positive"));
        String id = "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return ResponseEntity.status(HttpStatus.CREATED).body(new PaymentResponse(id, request.contributionId(), request.amount(), "SUCCESS", "Mock payment completed"));
    }
    public record PaymentRequest(long contributionId, double amount) {}
    public record PaymentResponse(String paymentId, long contributionId, double amount, String status, String message) {}
}
