package com.claims.orchestrator.port;

import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import java.util.List;
import java.util.Optional;

/** Language understanding part of the pipeline (LLM or heuristic implementation). */
public interface ClaimAssessor {

    /** Picks the catalog module the claim belongs to, empty when none fits. */
    Optional<String> detectModule(String claimText, List<ModuleInfo> catalog);

    /** Proposes type and base priority. Business rules are applied afterwards, not here. */
    Assessment assess(String claimText, String moduleCode, List<IncidentInfo> activeIncidents);

    record Assessment(ClaimType type, Priority priority, String justification) {
    }
}
