package com.claims.mcp;

import com.claims.contract.ActionInfo;
import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;

/** Read-only MCP tools exposed to the orchestrator (Phase 1). */
@Component
public class DomainTools {

    /** Action codes that make sense per module. */
    private static final Map<String, Set<String>> BY_MODULE = Map.of(
            "BILLING", Set.of("REFUND_REQUEST", "INVOICE_RESEND"),
            "AUTH", Set.of("PASSWORD_RESET", "UNLOCK_ACCOUNT"),
            "REPORTS", Set.of("REGENERATE_REPORT"),
            "API", Set.of());

    private final DomainData data;

    public DomainTools(DomainData data) {
        this.data = data;
    }

    @Tool(description = "Returns the live catalog of modules/topics a claim can belong to.")
    public List<ModuleInfo> getModulesCatalog() {
        return data.modules();
    }

    @Tool(description = "Returns the active incidents of a module. Empty list when there are none.")
    public List<IncidentInfo> findActiveIncidentsByModule(
            @ToolParam(description = "Module code, e.g. BILLING") String moduleCode) {
        return data.incidents().stream().filter(i -> i.moduleCode().equalsIgnoreCase(moduleCode)).toList();
    }

    @Tool(description = "Lists (without executing) the actions available for a module, priority and claim type.")
    public List<ActionInfo> listAvailableActions(
            @ToolParam(description = "Module code, e.g. BILLING") String moduleCode,
            @ToolParam(description = "Priority: P0, P1, P2 or P3") String priority,
            @ToolParam(description = "Claim type, e.g. BILLING or TECHNICAL_FAULT") String claimType) {
        Priority p = Priority.valueOf(priority.toUpperCase());
        ClaimType type = ClaimType.valueOf(claimType.toUpperCase());
        Set<String> allowed = BY_MODULE.getOrDefault(moduleCode.toUpperCase(), Set.of());
        boolean urgent = p.ordinal() <= Priority.P1.ordinal();
        boolean fault = type == ClaimType.TECHNICAL_FAULT;
        boolean hasIncident = !findActiveIncidentsByModule(moduleCode).isEmpty();
        return data.actions().stream()
                .filter(a -> allowed.contains(a.actionCode())
                        || (fault && a.actionCode().equals("OPEN_INCIDENT_TICKET"))
                        || (urgent && a.actionCode().equals("ESCALATE_ONCALL"))
                        || (hasIncident && a.actionCode().equals("LINK_TO_INCIDENT")))
                .toList();
    }
}
