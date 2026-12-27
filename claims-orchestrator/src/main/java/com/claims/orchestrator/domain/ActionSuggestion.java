package com.claims.orchestrator.domain;

import com.claims.contract.ActionInfo;
import java.util.List;
import java.util.Map;

/**
 * A suggested (never executed in Phase 1) action. {@code missingParams} lists the required
 * params that the claim metadata does not provide, so Phase 2 knows what to ask for.
 */
public record ActionSuggestion(String actionCode, String description, boolean requiresApproval,
                               List<String> missingParams) implements java.io.Serializable {

    public static ActionSuggestion from(ActionInfo action, Map<String, String> claimMetadata) {
        List<String> missing = action.requiredParams().stream()
                .filter(p -> claimMetadata.get(p) == null || claimMetadata.get(p).isBlank())
                .toList();
        return new ActionSuggestion(action.actionCode(), action.description(), action.requiresApproval(), missing);
    }
}
