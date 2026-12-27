package com.claims.orchestrator;

import static org.assertj.core.api.Assertions.assertThat;

import com.claims.contract.IncidentInfo;
import com.claims.contract.Priority;
import com.claims.contract.Severity;
import com.claims.orchestrator.assess.PriorityPolicy;
import com.claims.orchestrator.domain.CustomerTier;
import java.util.List;
import org.junit.jupiter.api.Test;

class PriorityPolicyTest {

    private final PriorityPolicy policy = new PriorityPolicy();
    private final IncidentInfo critical = new IncidentInfo("I", "API", "t", Severity.CRITICAL);

    @Test
    void standardCustomerWithoutIncidentsKeepsBasePriority() {
        var d = policy.apply(Priority.P3, CustomerTier.STANDARD, List.of());
        assertThat(d.priority()).isEqualTo(Priority.P3);
        assertThat(d.appliedRules()).isEmpty();
    }

    @Test
    void criticalIncidentSetsFloorAtP1() {
        assertThat(policy.apply(Priority.P3, CustomerTier.STANDARD, List.of(critical)).priority())
                .isEqualTo(Priority.P1);
    }

    @Test
    void enterpriseIsEscalatedOneLevelButNeverAboveP0() {
        assertThat(policy.apply(Priority.P2, CustomerTier.ENTERPRISE, List.of()).priority()).isEqualTo(Priority.P1);
        assertThat(policy.apply(Priority.P0, CustomerTier.ENTERPRISE, List.of()).priority()).isEqualTo(Priority.P0);
    }

    @Test
    void premiumIsNeverBelowP2() {
        assertThat(policy.apply(Priority.P3, CustomerTier.PREMIUM, List.of()).priority()).isEqualTo(Priority.P2);
    }
}
