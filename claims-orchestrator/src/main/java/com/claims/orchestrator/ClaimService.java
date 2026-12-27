package com.claims.orchestrator;

import com.claims.contract.IncidentInfo;
import com.claims.orchestrator.api.ClaimResponse;
import com.claims.orchestrator.api.CreateClaimRequest;
import com.claims.orchestrator.domain.ActionSuggestion;
import com.claims.orchestrator.domain.ClaimEntity;
import com.claims.orchestrator.domain.ClaimRepository;
import com.claims.orchestrator.domain.ClaimStatus;
import com.claims.orchestrator.domain.ClassificationEntity;
import com.claims.orchestrator.domain.ClassificationRepository;
import com.claims.orchestrator.graph.ClaimGraph;
import com.claims.orchestrator.graph.ClaimState;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Persists the claim, runs the LangGraph4j flow and persists the outcome. Deliberately not
 * transactional as a whole: the claim must survive a failure in the (remote) processing steps.
 */
@Service
public class ClaimService {

    private static final Logger log = LoggerFactory.getLogger(ClaimService.class);

    private final ClaimRepository claims;
    private final ClassificationRepository classifications;
    private final ClaimGraph graph;
    private final ObjectMapper mapper;

    public ClaimService(ClaimRepository claims, ClassificationRepository classifications, ClaimGraph graph,
                        ObjectMapper mapper) {
        this.claims = claims;
        this.classifications = classifications;
        this.graph = graph;
        this.mapper = mapper;
    }

    public ClaimResponse submit(CreateClaimRequest request) {
        ClaimEntity claim = claims.save(new ClaimEntity(request.customerId(), request.tierOrDefault(),
                request.text(), toJson(request.metadataOrEmpty())));
        claim.changeStatus(ClaimStatus.PROCESSING);
        claims.save(claim);
        try {
            ClaimState result = graph.run(ClaimState.input(claim.getText(), claim.getCustomerTier(),
                    request.metadataOrEmpty()));
            classifications.save(new ClassificationEntity(claim.getId(), result.moduleCode().orElse(null),
                    result.claimType().orElseThrow(), result.priority().orElseThrow(), result.justification(),
                    toJson(result.incidents()), toJson(result.actions())));
            claim.changeStatus(result.moduleCode().isPresent() ? ClaimStatus.CLASSIFIED : ClaimStatus.NEEDS_REVIEW);
            claims.save(claim);
        } catch (RuntimeException e) {
            log.error("Claim {} processing failed", claim.getId(), e);
            claim.changeStatus(ClaimStatus.FAILED);
            claims.save(claim);
            throw new ClaimProcessingException(claim.getId(), e);
        }
        return get(claim.getId()).orElseThrow();
    }

    public Optional<ClaimResponse> get(UUID id) {
        return claims.findById(id).map(c -> {
            Optional<ClassificationEntity> cl = classifications.findByClaimId(id);
            return new ClaimResponse(c.getId(), c.getStatus(), c.getCustomerId(), c.getCustomerTier(), c.getText(),
                    cl.map(ClassificationEntity::getModuleCode).orElse(null),
                    cl.map(ClassificationEntity::getClaimType).orElse(null),
                    cl.map(ClassificationEntity::getPriority).orElse(null),
                    cl.map(ClassificationEntity::getJustification).orElse(null),
                    cl.map(x -> this.<IncidentInfo>fromJson(x.getActiveIncidentsJson(),
                            new TypeReference<>() { })).orElse(List.of()),
                    cl.map(x -> this.<ActionSuggestion>fromJson(x.getSuggestedActionsJson(),
                            new TypeReference<>() { })).orElse(List.of()));
        });
    }

    private String toJson(Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private <T> List<T> fromJson(String json, TypeReference<List<T>> type) {
        try {
            return mapper.readValue(json, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    public static class ClaimProcessingException extends RuntimeException {
        private final transient UUID claimId;

        public ClaimProcessingException(UUID claimId, Throwable cause) {
            super("Claim " + claimId + " was stored but could not be processed", cause);
            this.claimId = claimId;
        }

        public UUID claimId() {
            return claimId;
        }
    }
}
