package com.claims.orchestrator;

import com.claims.contract.ActionInfo;
import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import com.claims.contract.Severity;
import com.claims.orchestrator.port.DomainCatalog;
import java.util.List;

/** In-memory catalog for tests; no MCP server needed. */
public class FakeDomainCatalog implements DomainCatalog {

    public boolean failing = false;

    @Override
    public List<ModuleInfo> modules() {
        if (failing) {
            throw new IllegalStateException("MCP server unavailable");
        }
        return List.of(
                new ModuleInfo("BILLING", "Billing", "Invoices", List.of("invoice", "refund")),
                new ModuleInfo("API", "API", "Public API", List.of("api", "timeout")));
    }

    @Override
    public List<IncidentInfo> activeIncidents(String moduleCode) {
        return "API".equals(moduleCode)
                ? List.of(new IncidentInfo("INC-1", "API", "5xx spike", Severity.CRITICAL))
                : List.of();
    }

    @Override
    public List<ActionInfo> availableActions(String moduleCode, Priority priority, ClaimType type) {
        return "BILLING".equals(moduleCode)
                ? List.of(new ActionInfo("REFUND_REQUEST", "Create refund request", true, List.of("invoiceId")))
                : List.of(new ActionInfo("ESCALATE_ONCALL", "Page on-call", true, List.of()));
    }
}
