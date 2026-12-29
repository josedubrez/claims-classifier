package com.claims.orchestrator;

import static org.assertj.core.api.Assertions.assertThat;

import com.claims.contract.ClaimType;
import com.claims.contract.Priority;
import com.claims.orchestrator.assess.HeuristicClaimAssessor;
import com.claims.orchestrator.assess.PriorityPolicy;
import com.claims.orchestrator.domain.CustomerTier;
import com.claims.orchestrator.graph.ClaimGraph;
import com.claims.orchestrator.graph.ClaimState;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ClaimGraphTest {

    private final ClaimGraph graph = newGraph();

    private static ClaimGraph newGraph() {
        try {
            return new ClaimGraph(new FakeDomainCatalog(), new HeuristicClaimAssessor(), new PriorityPolicy());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void billingClaimGetsModuleTypeAndActionWithMissingParams() {
        ClaimState s = graph.run(ClaimState.input("Please refund my last invoice", CustomerTier.STANDARD, Map.of()));

        assertThat(s.moduleCode()).contains("BILLING");
        assertThat(s.claimType()).contains(ClaimType.BILLING);
        assertThat(s.priority()).contains(Priority.P2);
        assertThat(s.actions()).hasSize(1);
        assertThat(s.actions().get(0).actionCode()).isEqualTo("REFUND_REQUEST");
        assertThat(s.actions().get(0).missingParams()).containsExactly("invoiceId");
    }

    @Test
    void providedMetadataRemovesMissingParams() {
        ClaimState s = graph.run(ClaimState.input("refund please", CustomerTier.STANDARD,
                Map.of("invoiceId", "F-1")));

        assertThat(s.actions().get(0).missingParams()).isEmpty();
    }

    @Test
    void activeCriticalIncidentRaisesPriority() {
        ClaimState s = graph.run(ClaimState.input("api timeout on my integration", CustomerTier.STANDARD, Map.of()));

        assertThat(s.incidents()).hasSize(1);
        assertThat(s.priority()).contains(Priority.P1);
        assertThat(s.justification()).contains("incidente crítico activo")
                .contains("Evaluación heurística").contains("prioridad base P2. Reglas aplicadas:");
    }

    @Test
    void unknownModuleIsClassifiedButGetsNoActions() {
        ClaimState s = graph.run(ClaimState.input("Hello, how are you?", CustomerTier.STANDARD, Map.of()));

        assertThat(s.moduleCode()).isEmpty();
        assertThat(s.priority()).isPresent();
        assertThat(s.actions()).isEmpty();
    }
}
