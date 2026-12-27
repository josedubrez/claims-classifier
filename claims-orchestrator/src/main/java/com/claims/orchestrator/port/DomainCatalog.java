package com.claims.orchestrator.port;

import com.claims.contract.ActionInfo;
import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import java.util.List;

/** Read-only view of the domain. Production implementation talks to the MCP server. */
public interface DomainCatalog {

    List<ModuleInfo> modules();

    List<IncidentInfo> activeIncidents(String moduleCode);

    List<ActionInfo> availableActions(String moduleCode, Priority priority, ClaimType type);
}
