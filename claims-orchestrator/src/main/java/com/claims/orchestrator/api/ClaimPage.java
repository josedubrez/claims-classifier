package com.claims.orchestrator.api;

import java.util.List;

/** Response of {@code GET /api/claims}. */
public record ClaimPage(List<ClaimSummary> items, int page, int size, long total) {
}
