package com.claims.orchestrator.domain;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassificationRepository extends JpaRepository<ClassificationEntity, UUID> {
    Optional<ClassificationEntity> findByClaimId(UUID claimId);
}
