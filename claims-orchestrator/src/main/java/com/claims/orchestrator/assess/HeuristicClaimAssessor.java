package com.claims.orchestrator.assess;

import com.claims.contract.ClaimType;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Priority;
import com.claims.orchestrator.port.ClaimAssessor;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Keyword based assessor: lets the system run end to end without an LLM key. */
@Component
@ConditionalOnProperty(name = "claims.assessor", havingValue = "heuristic", matchIfMissing = true)
public class HeuristicClaimAssessor implements ClaimAssessor {

    private static final List<String> URGENT = List.of("down", "outage", "ca\u00eddo", "caida", "cannot",
            "no puedo", "urgent", "urgente", "data loss", "perd\u00ed", "bloqueado", "locked");
    private static final List<String> FEATURE = List.of("feature", "would be nice", "ser\u00eda bueno",
            "suggestion", "sugerencia");

    @Override
    public Optional<String> detectModule(String claimText, List<ModuleInfo> catalog) {
        String text = claimText.toLowerCase(Locale.ROOT);
        return catalog.stream()
                .map(m -> new Score(m.code(), m.keywords().stream().filter(text::contains).count()))
                .filter(s -> s.hits() > 0)
                .max(Comparator.comparingLong(Score::hits))
                .map(Score::code);
    }

    @Override
    public Assessment assess(String claimText, String moduleCode, List<IncidentInfo> activeIncidents) {
        String text = claimText.toLowerCase(Locale.ROOT);
        boolean urgent = URGENT.stream().anyMatch(text::contains);
        boolean feature = FEATURE.stream().anyMatch(text::contains);
        ClaimType type = ClaimType.OTHER;
        if (feature) {
            type = ClaimType.FEATURE_REQUEST;
        } else if ("BILLING".equals(moduleCode)) {
            type = ClaimType.BILLING;
        } else if ("AUTH".equals(moduleCode)) {
            type = ClaimType.ACCESS;
        } else if ("REPORTS".equals(moduleCode)) {
            type = ClaimType.DATA_QUALITY;
        } else if ("API".equals(moduleCode) || urgent) {
            type = ClaimType.TECHNICAL_FAULT;
        }
        Priority priority = feature ? Priority.P3 : urgent ? Priority.P1 : Priority.P2;
        return new Assessment(type, priority, "Evaluación heurística: tipo " + type + ", prioridad base " + priority
                + (urgent ? " (se detectó lenguaje urgente)" : "") + ".");
    }

    private record Score(String code, long hits) {
    }
}
