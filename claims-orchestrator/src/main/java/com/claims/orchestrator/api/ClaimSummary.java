package com.claims.orchestrator.api;

import com.claims.contract.ClaimType;
import com.claims.contract.Priority;
import com.claims.orchestrator.domain.ClaimStatus;
import com.claims.orchestrator.domain.CustomerTier;
import java.time.Instant;
import java.util.UUID;

/** Row of {@code GET /api/claims}. Classification fields are null until the claim is processed. */
public record ClaimSummary(
        UUID id,
        ClaimStatus status,
        String customerId,
        CustomerTier customerTier,
        String moduleCode,
        ClaimType claimType,
        Priority priority,
        Instant createdAt,
        String createdBy) {
}
