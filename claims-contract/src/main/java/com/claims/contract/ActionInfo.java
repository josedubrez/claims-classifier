package com.claims.contract;

import java.util.List;

/**
 * An action the system could perform for a claim. Phase 1 only suggests them; the shape
 * (code + required params + approval flag) is meant to be executable in Phase 2.
 */
public record ActionInfo(String actionCode, String description, boolean requiresApproval,
                         List<String> requiredParams) implements java.io.Serializable {
}
