package com.claims.orchestrator.graph;

import static org.bsc.langgraph4j.StateGraph.END;
import static org.bsc.langgraph4j.StateGraph.START;
import static org.bsc.langgraph4j.action.AsyncEdgeAction.edge_async;
import static org.bsc.langgraph4j.action.AsyncNodeAction.node_async;

import com.claims.contract.ModuleInfo;
import com.claims.orchestrator.assess.PriorityPolicy;
import com.claims.orchestrator.domain.ActionSuggestion;
import com.claims.orchestrator.port.ClaimAssessor;
import com.claims.orchestrator.port.DomainCatalog;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.bsc.langgraph4j.CompiledGraph;
import org.bsc.langgraph4j.GraphStateException;
import org.bsc.langgraph4j.StateGraph;
import org.springframework.stereotype.Component;

/**
 * Claim processing flow:
 * <pre>
 * START -> detectModule -(found)-> fetchIncidents -> classify -(module)-> suggestActions -> END
 *                       -(none)-----------------------> classify -(no module)-----------> END
 * </pre>
 */
@Component
public class ClaimGraph {

    static final String DETECT_MODULE = "detectModule";
    static final String FETCH_INCIDENTS = "fetchIncidents";
    static final String CLASSIFY = "classify";
    static final String SUGGEST_ACTIONS = "suggestActions";

    private final DomainCatalog catalog;
    private final ClaimAssessor assessor;
    private final PriorityPolicy policy;
    private final CompiledGraph<ClaimState> graph;

    public ClaimGraph(DomainCatalog catalog, ClaimAssessor assessor, PriorityPolicy policy)
            throws GraphStateException {
        this.catalog = catalog;
        this.assessor = assessor;
        this.policy = policy;
        this.graph = build();
    }

    /** Runs the flow and returns the final state. */
    public ClaimState run(Map<String, Object> input) {
        return graph.invoke(input).orElseThrow(() -> new IllegalStateException("Graph produced no state"));
    }

    private CompiledGraph<ClaimState> build() throws GraphStateException {
        return new StateGraph<>(ClaimState::new)
                .addNode(DETECT_MODULE, node_async(this::detectModule))
                .addNode(FETCH_INCIDENTS, node_async(this::fetchIncidents))
                .addNode(CLASSIFY, node_async(this::classify))
                .addNode(SUGGEST_ACTIONS, node_async(this::suggestActions))
                .addEdge(START, DETECT_MODULE)
                .addConditionalEdges(DETECT_MODULE,
                        edge_async(s -> s.moduleCode().isPresent() ? "found" : "unknown"),
                        Map.of("found", FETCH_INCIDENTS, "unknown", CLASSIFY))
                .addEdge(FETCH_INCIDENTS, CLASSIFY)
                .addConditionalEdges(CLASSIFY,
                        edge_async(s -> s.moduleCode().isPresent() ? "actions" : "done"),
                        Map.of("actions", SUGGEST_ACTIONS, "done", END))
                .addEdge(SUGGEST_ACTIONS, END)
                .compile();
    }

    private Map<String, Object> detectModule(ClaimState state) {
        List<ModuleInfo> modules = catalog.modules();
        Optional<String> module = assessor.detectModule(state.text(), modules);
        return module.<Map<String, Object>>map(code -> Map.of(ClaimState.MODULE, code)).orElse(Map.of());
    }

    private Map<String, Object> fetchIncidents(ClaimState state) {
        return Map.of(ClaimState.INCIDENTS, catalog.activeIncidents(state.moduleCode().orElseThrow()));
    }

    private Map<String, Object> classify(ClaimState state) {
        String module = state.moduleCode().orElse(null);
        var assessment = assessor.assess(state.text(), module, state.incidents());
        var decision = policy.apply(assessment.priority(), state.tier(), state.incidents());
        String justification = assessment.justification();
        if (!decision.appliedRules().isEmpty()) {
            justification += " Reglas aplicadas: " + String.join("; ", decision.appliedRules()) + ".";
        }
        Map<String, Object> update = new HashMap<>();
        update.put(ClaimState.TYPE, assessment.type());
        update.put(ClaimState.PRIORITY, decision.priority());
        update.put(ClaimState.JUSTIFICATION, justification);
        return update;
    }

    private Map<String, Object> suggestActions(ClaimState state) {
        List<ActionSuggestion> actions = catalog
                .availableActions(state.moduleCode().orElseThrow(), state.priority().orElseThrow(),
                        state.claimType().orElseThrow())
                .stream().map(a -> ActionSuggestion.from(a, state.metadata())).toList();
        return Map.of(ClaimState.ACTIONS, actions);
    }
}
