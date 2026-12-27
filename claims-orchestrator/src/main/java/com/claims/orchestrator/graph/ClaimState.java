package com.claims.orchestrator.graph;

import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.Priority;
import com.claims.orchestrator.domain.ActionSuggestion;
import com.claims.orchestrator.domain.CustomerTier;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.bsc.langgraph4j.state.AgentState;

/** Typed view over the LangGraph4j state map. Keys are the contract between nodes. */
public class ClaimState extends AgentState {

    public static final String TEXT = "text";
    public static final String TIER = "customerTier";
    public static final String METADATA = "metadata";
    public static final String MODULE = "moduleCode";
    public static final String INCIDENTS = "incidents";
    public static final String TYPE = "claimType";
    public static final String PRIORITY = "priority";
    public static final String JUSTIFICATION = "justification";
    public static final String ACTIONS = "actions";

    public ClaimState(Map<String, Object> init) {
        super(init);
    }

    public static Map<String, Object> input(String text, CustomerTier tier, Map<String, String> metadata) {
        return Map.of(TEXT, text, TIER, tier, METADATA, metadata);
    }

    public String text() {
        return this.<String>value(TEXT).orElseThrow();
    }

    public CustomerTier tier() {
        return this.<CustomerTier>value(TIER).orElse(CustomerTier.STANDARD);
    }

    public Map<String, String> metadata() {
        return this.<Map<String, String>>value(METADATA).orElse(Map.of());
    }

    public Optional<String> moduleCode() {
        return value(MODULE);
    }

    public List<IncidentInfo> incidents() {
        return this.<List<IncidentInfo>>value(INCIDENTS).orElse(List.of());
    }

    public Optional<ClaimType> claimType() {
        return value(TYPE);
    }

    public Optional<Priority> priority() {
        return value(PRIORITY);
    }

    public String justification() {
        return this.<String>value(JUSTIFICATION).orElse("");
    }

    public List<ActionSuggestion> actions() {
        return this.<List<ActionSuggestion>>value(ACTIONS).orElse(List.of());
    }
}
