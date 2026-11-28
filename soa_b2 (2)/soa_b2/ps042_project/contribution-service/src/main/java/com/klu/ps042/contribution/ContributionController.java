package com.klu.ps042.contribution;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/contributions")
public class ContributionController {
    private final RestClient.Builder restClientBuilder;
    private final Map<Long, Contribution> contributions = new ConcurrentHashMap<>();
    private final AtomicLong ids = new AtomicLong(1);

    public ContributionController(RestClient.Builder restClientBuilder) { this.restClientBuilder = restClientBuilder; }

    @PostMapping
    public ResponseEntity<?> contribute(@RequestBody ContributionRequest request,
                                        @RequestHeader(value = "X-User", defaultValue = "anonymous") String user) {
        if (request.amount() <= 0) return ResponseEntity.badRequest().body(Map.of("message", "Amount must be positive"));
        long id = ids.getAndIncrement();
        try {
            RestClient client = restClientBuilder.build();
            Map<?, ?> campaign = client.get().uri("http://CAMPAIGN-SERVICE/campaigns/{id}/validate", request.campaignId()).retrieve().body(Map.class);
            if (campaign == null || !Boolean.TRUE.equals(campaign.get("valid"))) return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Campaign not found"));
            double remaining = ((Number) campaign.get("remaining")).doubleValue();
            if (request.amount() > remaining && remaining > 0) return ResponseEntity.badRequest().body(Map.of("message", "Contribution exceeds remaining campaign goal"));

            PaymentResponse payment = client.post().uri("http://PAYMENT-SERVICE/payments").body(new PaymentRequest(id, request.amount())).retrieve().body(PaymentResponse.class);
            if (payment == null || !"SUCCESS".equals(payment.status())) return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(Map.of("message", "Payment failed"));

            CampaignResponse updated = client.post().uri("http://CAMPAIGN-SERVICE/campaigns/{id}/fund?amount={amount}", request.campaignId(), request.amount()).retrieve().body(CampaignResponse.class);
            Contribution saved = new Contribution(id, request.campaignId(), user, request.amount(), payment.paymentId(), "SUCCESS");
            contributions.put(id, saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("contribution", saved, "campaign", updated));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("message", "Inter-service request failed", "detail", ex.getMessage()));
        }
    }

    @GetMapping
    public Collection<Contribution> all() { return contributions.values(); }

    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable long id) {
        Contribution c = contributions.get(id);
        return c == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(c);
    }

    record ContributionRequest(long campaignId, double amount) {}
    record PaymentRequest(long contributionId, double amount) {}
    record PaymentResponse(String paymentId, long contributionId, double amount, String status, String message) {}
    record CampaignResponse(long id, String title, String description, double goalAmount, double raisedAmount, String creator) {}
    record Contribution(long id, long campaignId, String contributor, double amount, String paymentId, String status) {}
}
