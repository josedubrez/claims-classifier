package com.claims.orchestrator.domain;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClassificationRepository extends JpaRepository<ClassificationEntity, UUID> {
    Optional<ClassificationEntity> findByClaimId(UUID claimId);

    List<ClassificationEntity> findByClaimIdIn(Collection<UUID> claimIds);
}
