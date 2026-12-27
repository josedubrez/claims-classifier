package com.claims.orchestrator.api;

import com.claims.orchestrator.domain.CustomerTier;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;

/**
 * Body of {@code POST /api/claims}. {@code metadata} carries optional business data
 * (e.g. invoiceId, userEmail) used to compute the {@code missingParams} of each action.
 */
public record CreateClaimRequest(
        @NotBlank @Size(max = 100) String customerId,
        CustomerTier customerTier,
        @NotBlank @Size(max = 4000) String text,
        Map<String, String> metadata) {

    public CustomerTier tierOrDefault() {
        return customerTier == null ? CustomerTier.STANDARD : customerTier;
    }

    public Map<String, String> metadataOrEmpty() {
        return metadata == null ? Map.of() : metadata;
    }
}
