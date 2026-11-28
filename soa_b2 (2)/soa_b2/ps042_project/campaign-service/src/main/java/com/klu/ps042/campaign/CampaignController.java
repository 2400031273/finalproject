
package com.klu.ps042.campaign;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/campaigns")
public class CampaignController {

    private final SecretKey key = loadKey();

    private static SecretKey loadKey() {
        String secret = System.getenv("JWT_SECRET");
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be set to at least 32 bytes");
        }
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    private final Map<Long, Campaign> campaigns =
            new ConcurrentHashMap<>();

    private final AtomicLong ids = new AtomicLong(1);

    // CREATE CAMPAIGN
    @PostMapping
    public ResponseEntity<?> create(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody CampaignRequest request) {

        try {
            String role = role(auth);
            String creator = username(auth);

            if (!"CREATOR".equals(role)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "CREATOR role required"));
            }

            if (request.title() == null || request.title().isBlank()
                    || request.goalAmount() <= 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message",
                                "Title and positive goalAmount are required"));
            }

            long id = ids.getAndIncrement();

            Campaign campaign = new Campaign(
                    id,
                    request.title(),
                    request.description(),
                    request.goalAmount(),
                    0.0,
                    creator
            );

            campaigns.put(id, campaign);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(campaign);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid token"));
        }
    }

    // READ ALL CAMPAIGNS
    @GetMapping
    public Collection<Campaign> all() {
        return campaigns.values();
    }

    // READ CAMPAIGN BY ID
    @GetMapping("/{id}")
    public ResponseEntity<?> get(@PathVariable long id) {

        Campaign campaign = campaigns.get(id);

        if (campaign == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(campaign);
    }

    // UPDATE CAMPAIGN
    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @PathVariable long id,
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestBody CampaignRequest request) {

        try {
            String role = role(auth);
            String creator = username(auth);

            if (!"CREATOR".equals(role)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "CREATOR role required"));
            }

            Campaign existing = campaigns.get(id);

            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            if (!existing.creator().equals(creator)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message",
                                "You can update only your campaigns"));
            }

            if (request.title() == null || request.title().isBlank()
                    || request.goalAmount() <= 0) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message",
                                "Title and positive goalAmount are required"));
            }

            Campaign updated = new Campaign(
                    id,
                    request.title(),
                    request.description(),
                    request.goalAmount(),
                    existing.raisedAmount(),
                    existing.creator()
            );

            campaigns.put(id, updated);

            return ResponseEntity.ok(updated);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid token"));
        }
    }

    // DELETE CAMPAIGN
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @PathVariable long id,
            @RequestHeader(value = "Authorization", required = false) String auth) {

        try {
            String role = role(auth);
            String creator = username(auth);

            if (!"CREATOR".equals(role)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "CREATOR role required"));
            }

            Campaign existing = campaigns.get(id);

            if (existing == null) {
                return ResponseEntity.notFound().build();
            }

            if (!existing.creator().equals(creator)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("message",
                                "You can delete only your campaigns"));
            }

            campaigns.remove(id);

            return ResponseEntity.ok(
                    Map.of(
                            "message", "Campaign deleted successfully",
                            "campaignId", id
                    )
            );

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid token"));
        }
    }

    // ADD FUNDS TO CAMPAIGN
    @PostMapping("/{id}/fund")
    public ResponseEntity<?> fund(
            @PathVariable long id,
            @RequestParam double amount) {

        Campaign campaign = campaigns.get(id);

        if (campaign == null) {
            return ResponseEntity.notFound().build();
        }

        if (amount <= 0) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Amount must be positive"));
        }

        Campaign updated = new Campaign(
                campaign.id(),
                campaign.title(),
                campaign.description(),
                campaign.goalAmount(),
                campaign.raisedAmount() + amount,
                campaign.creator()
        );

        campaigns.put(id, updated);

        return ResponseEntity.ok(updated);
    }

    // VALIDATE CAMPAIGN
    @GetMapping("/{id}/validate")
    public ResponseEntity<?> validate(@PathVariable long id) {

        Campaign campaign = campaigns.get(id);

        if (campaign == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of(
                            "valid", false,
                            "message", "Campaign not found"
                    ));
        }

        return ResponseEntity.ok(
                Map.of(
                        "valid", true,
                        "campaignId", id,
                        "goalAmount", campaign.goalAmount(),
                        "raisedAmount", campaign.raisedAmount(),
                        "remaining", Math.max(
                                0,
                                campaign.goalAmount() - campaign.raisedAmount()
                        )
                )
        );
    }

    // GET JWT ROLE
    private String role(String auth) {
        return claims(auth).get("role", String.class);
    }

    // GET JWT USERNAME
    private String username(String auth) {
        return claims(auth).getSubject();
    }

    // VALIDATE JWT TOKEN
    private io.jsonwebtoken.Claims claims(String auth) {

        if (auth == null || !auth.startsWith("Bearer ")) {
            throw new IllegalArgumentException("Missing token");
        }

        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(auth.substring(7))
                .getPayload();
    }

    // REQUEST RECORD
    public record CampaignRequest(
            String title,
            String description,
            double goalAmount
    ) {}

    // CAMPAIGN RECORD
    public record Campaign(
            long id,
            String title,
            String description,
            double goalAmount,
            double raisedAmount,
            String creator
    ) {}
}
