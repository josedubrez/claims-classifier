package com.claims.orchestrator.domain;

import com.claims.contract.ClaimType;
import com.claims.contract.Priority;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Classification result plus an immutable snapshot of the suggested actions. */
@Entity
@Table(name = "claim_classifications")
public class ClassificationEntity {

    @Id
    private UUID id;
    @Column(name = "claim_id", nullable = false, unique = true)
    private UUID claimId;
    @Column(name = "module_code")
    private String moduleCode;
    @Enumerated(EnumType.STRING)
    @Column(name = "claim_type", nullable = false)
    private ClaimType claimType;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority;
    @Column(nullable = false)
    private String justification;
    @Column(name = "active_incidents_json", nullable = false)
    private String activeIncidentsJson;
    @Column(name = "suggested_actions_json", nullable = false)
    private String suggestedActionsJson;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ClassificationEntity() {
    }

    public ClassificationEntity(UUID claimId, String moduleCode, ClaimType claimType, Priority priority,
                                String justification, String activeIncidentsJson, String suggestedActionsJson) {
        this.id = UUID.randomUUID();
        this.claimId = claimId;
        this.moduleCode = moduleCode;
        this.claimType = claimType;
        this.priority = priority;
        this.justification = justification;
        this.activeIncidentsJson = activeIncidentsJson;
        this.suggestedActionsJson = suggestedActionsJson;
        this.createdAt = Instant.now();
    }

    public UUID getClaimId() { return claimId; }
    public String getModuleCode() { return moduleCode; }
    public ClaimType getClaimType() { return claimType; }
    public Priority getPriority() { return priority; }
    public String getJustification() { return justification; }
    public String getActiveIncidentsJson() { return activeIncidentsJson; }
    public String getSuggestedActionsJson() { return suggestedActionsJson; }
}
