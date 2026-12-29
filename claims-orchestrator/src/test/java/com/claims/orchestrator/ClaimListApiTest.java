package com.claims.orchestrator;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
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
class ClaimListApiTest {

    @Autowired
    MockMvc mvc;

    @Test
    void listIsPaginatedNewestFirstWithSummaries() throws Exception {
        String analyst = TestAuth.bearer(mvc, "analyst", "Analyst123!");
        for (String id : new String[] {"list-1", "list-2", "list-3"}) {
            mvc.perform(post("/api/claims").header("Authorization", analyst)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"customerId\":\"" + id + "\",\"customerTier\":\"PREMIUM\","
                                    + "\"text\":\"refund invoice\"}"))
                    .andExpect(status().isCreated());
            Thread.sleep(15);
        }
        String viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");

        mvc.perform(get("/api/claims?page=0&size=2").header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.total").value(Matchers.greaterThanOrEqualTo(3)))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].customerId").value("list-3"))
                .andExpect(jsonPath("$.items[1].customerId").value("list-2"))
                .andExpect(jsonPath("$.items[0].status").value("CLASSIFIED"))
                .andExpect(jsonPath("$.items[0].customerTier").value("PREMIUM"))
                .andExpect(jsonPath("$.items[0].moduleCode").value("BILLING"))
                .andExpect(jsonPath("$.items[0].claimType").value("BILLING"))
                .andExpect(jsonPath("$.items[0].priority").isNotEmpty())
                .andExpect(jsonPath("$.items[0].id").isNotEmpty())
                .andExpect(jsonPath("$.items[0].createdAt").isNotEmpty())
                .andExpect(jsonPath("$.items[0].createdBy").value("analyst"))
                .andExpect(jsonPath("$.items[0].text").doesNotExist());
    }

    @Test
    void secondPageContinuesTheOrdering() throws Exception {
        String analyst = TestAuth.bearer(mvc, "analyst", "Analyst123!");
        for (String id : new String[] {"page-1", "page-2"}) {
            mvc.perform(post("/api/claims").header("Authorization", analyst)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"customerId\":\"" + id + "\",\"text\":\"refund invoice\"}"))
                    .andExpect(status().isCreated());
            Thread.sleep(15);
        }
        String viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");
        mvc.perform(get("/api/claims?page=1&size=1").header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].customerId").value("page-1"));
    }

    @Test
    void defaultsAreFirstPageOfTen() throws Exception {
        String viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");
        mvc.perform(get("/api/claims").header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10));
    }

    @Test
    void pageBeyondTheEndIsEmpty() throws Exception {
        String viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");
        mvc.perform(get("/api/claims?page=9999&size=10").header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));
    }

    @Test
    void hugePageNumberIsClampedInsteadOfFailing() throws Exception {
        String viewer = TestAuth.bearer(mvc, "viewer", "Viewer123!");
        mvc.perform(get("/api/claims?page=2147483647&size=10").header("Authorization", viewer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));
    }
}
