package com.claims.orchestrator;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {
        "claims.mcp.enabled=false",
        "spring.ai.mcp.client.enabled=false",
        "claims.assessor=heuristic",
        "spring.datasource.url=jdbc:h2:mem:claims;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password="})
@AutoConfigureMockMvc
@Import(ClaimApiTest.Config.class)
class ClaimApiTest {

    @TestConfiguration
    static class Config {
        @Bean
        FakeDomainCatalog fakeDomainCatalog() {
            return new FakeDomainCatalog();
        }
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    FakeDomainCatalog catalog;

    String analyst;
    String viewer;

    @BeforeEach
    void reset() throws Exception {
        catalog.failing = false;
        analyst = TestAuth.bearer(mvc, "analyst", "Analyst123!");
        viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");
    }

    @Test
    void postClassifiesPersistsAndCanBeReadBack() throws Exception {
        String body = """
                {"customerId":"c-1","customerTier":"ENTERPRISE",
                 "text":"I need a refund for my invoice","metadata":{"invoiceId":"F-9"}}""";

        String location = mvc.perform(post("/api/claims").header("Authorization", analyst).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CLASSIFIED"))
                .andExpect(jsonPath("$.moduleCode").value("BILLING"))
                .andExpect(jsonPath("$.claimType").value("BILLING"))
                .andExpect(jsonPath("$.priority").value("P1"))
                .andExpect(jsonPath("$.availableActions[0].actionCode").value("REFUND_REQUEST"))
                .andExpect(jsonPath("$.availableActions[0].requiresApproval").value(true))
                .andExpect(jsonPath("$.availableActions[0].missingParams").isEmpty())
                .andReturn().getResponse().getHeader("Location");

        mvc.perform(get(location).header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.priority").value("P1"))
                .andExpect(jsonPath("$.availableActions.length()").value(1));
    }

    @Test
    void claimWithoutKnownModuleNeedsReview() throws Exception {
        mvc.perform(post("/api/claims").header("Authorization", analyst).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"c-2\",\"text\":\"hello there\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NEEDS_REVIEW"))
                .andExpect(jsonPath("$.moduleCode").doesNotExist())
                .andExpect(jsonPath("$.availableActions").isEmpty());
    }

    @Test
    void blankTextIsRejected() throws Exception {
        mvc.perform(post("/api/claims").header("Authorization", analyst).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"c-3\",\"text\":\" \"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownClaimIs404() throws Exception {
        mvc.perform(get("/api/claims/00000000-0000-0000-0000-000000000000").header("Authorization", viewer)).andExpect(status().isNotFound());
    }

    @Test
    void domainFailureKeepsTheClaimAsFailedAndReturns502() throws Exception {
        catalog.failing = true;
        mvc.perform(post("/api/claims").header("Authorization", analyst).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"c-4\",\"text\":\"refund invoice\"}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.claimId").exists());
    }
}
