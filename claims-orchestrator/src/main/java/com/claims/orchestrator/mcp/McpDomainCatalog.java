package com.claims.orchestrator.mcp;

import com.claims.contract.ActionInfo;
import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import com.claims.orchestrator.port.DomainCatalog;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.modelcontextprotocol.client.McpSyncClient;
import io.modelcontextprotocol.spec.McpSchema;
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** {@link DomainCatalog} backed by the domain MCP server (Spring AI MCP client). */
@Component
@ConditionalOnProperty(name = "claims.mcp.enabled", havingValue = "true", matchIfMissing = true)
public class McpDomainCatalog implements DomainCatalog {

    private final McpSyncClient client;
    private final ObjectMapper mapper;

    public McpDomainCatalog(List<McpSyncClient> clients, ObjectMapper mapper) {
        if (clients.isEmpty()) {
            throw new IllegalStateException("No MCP client configured (spring.ai.mcp.client.*)");
        }
        this.client = clients.get(0);
        this.mapper = mapper;
    }

    @Override
    public List<ModuleInfo> modules() {
        return call("getModulesCatalog", Map.of(), new TypeReference<>() { });
    }

    @Override
    public List<IncidentInfo> activeIncidents(String moduleCode) {
        return call("findActiveIncidentsByModule", Map.of("moduleCode", moduleCode), new TypeReference<>() { });
    }

    @Override
    public List<ActionInfo> availableActions(String moduleCode, Priority priority, ClaimType type) {
        return call("listAvailableActions",
                Map.of("moduleCode", moduleCode, "priority", priority.name(), "claimType", type.name()),
                new TypeReference<>() { });
    }

    private <T> List<T> call(String tool, Map<String, Object> args, TypeReference<List<T>> type) {
        McpSchema.CallToolResult result = client.callTool(new McpSchema.CallToolRequest(tool, args));
        if (Boolean.TRUE.equals(result.isError())) {
            throw new IllegalStateException("MCP tool " + tool + " failed: " + result.content());
        }
        // A List result may be sent as one JSON array text or as one text item per element.
        List<String> texts = result.content().stream()
                .filter(McpSchema.TextContent.class::isInstance)
                .map(c -> ((McpSchema.TextContent) c).text())
                .toList();
        try {
            if (texts.isEmpty()) {
                return List.of();
            }
            if (texts.size() == 1 && texts.get(0).trim().startsWith("[")) {
                return mapper.readValue(texts.get(0), type);
            }
            String joined = "[" + String.join(",", texts) + "]";
            return mapper.readValue(joined, type);
        } catch (Exception e) {
            throw new IllegalStateException("Cannot parse MCP tool " + tool + " response", e);
        }
    }
}
