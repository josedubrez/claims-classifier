package com.claims.orchestrator.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Entity;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "claims")
public class ClaimEntity {

    @Id
    private UUID id;
    @Column(name = "customer_id", nullable = false)
    private String customerId;
    @Enumerated(EnumType.STRING)
    @Column(name = "customer_tier", nullable = false)
    private CustomerTier customerTier;
    @Column(nullable = false)
    private String text;
    @Column(name = "metadata_json", nullable = false)
    private String metadataJson;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ClaimStatus status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
    @Column(name = "created_by")
    private String createdBy;

    protected ClaimEntity() {
    }

    public ClaimEntity(String customerId, CustomerTier customerTier, String text, String metadataJson,
                       String createdBy) {
        this.createdBy = createdBy;
        this.id = UUID.randomUUID();
        this.customerId = customerId;
        this.customerTier = customerTier;
        this.text = text;
        this.metadataJson = metadataJson;
        this.status = ClaimStatus.RECEIVED;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public void changeStatus(ClaimStatus newStatus) {
        this.status = newStatus;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getCustomerId() { return customerId; }
    public CustomerTier getCustomerTier() { return customerTier; }
    public String getText() { return text; }
    public String getMetadataJson() { return metadataJson; }
    public ClaimStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public String getCreatedBy() { return createdBy; }
}
