package com.claims.orchestrator.api;

import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.Priority;
import com.claims.orchestrator.domain.ActionSuggestion;
import com.claims.orchestrator.domain.ClaimStatus;
import com.claims.orchestrator.domain.CustomerTier;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Claim plus its classification. Classification fields are null until the claim is processed. */
public record ClaimResponse(
        UUID id,
        ClaimStatus status,
        String customerId,
        CustomerTier customerTier,
        String text,
        String moduleCode,
        ClaimType claimType,
        Priority priority,
        String justification,
        List<IncidentInfo> activeIncidents,
        List<ActionSuggestion> availableActions,
        Instant createdAt,
        String createdBy) {
}
