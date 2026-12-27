package com.claims.orchestrator.assess;

import com.claims.contract.IncidentInfo;
import com.claims.contract.Priority;
import com.claims.contract.Severity;
import com.claims.orchestrator.domain.CustomerTier;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/** Deterministic business rules applied on top of the assessor's base priority. */
@Component
public class PriorityPolicy {

    public record Decision(Priority priority, List<String> appliedRules) {
    }

    public Decision apply(Priority base, CustomerTier tier, List<IncidentInfo> incidents) {
        Priority result = base;
        List<String> rules = new ArrayList<>();
        if (incidents.stream().anyMatch(i -> i.severity() == Severity.CRITICAL)) {
            Priority floor = Priority.mostUrgent(result, Priority.P1);
            if (floor != result) {
                rules.add("critical active incident on the module: at least P1");
                result = floor;
            }
        }
        if (tier == CustomerTier.ENTERPRISE && result != Priority.P0) {
            result = result.escalate();
            rules.add("ENTERPRISE customer: escalated one level");
        } else if (tier == CustomerTier.PREMIUM && result == Priority.P3) {
            result = Priority.P2;
            rules.add("PREMIUM customer: never below P2");
        }
        return new Decision(result, List.copyOf(rules));
    }
}
