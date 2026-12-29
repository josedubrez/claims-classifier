package com.claims.orchestrator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Duration;
import java.time.Instant;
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
class AuthApiTest {

    private static final String CLAIM = "{\"customerId\":\"c-auth\",\"text\":\"refund invoice\"}";

    @Autowired
    MockMvc mvc;

    private String login(String user, String pass) {
        return "{\"username\":\"" + user + "\",\"password\":\"" + pass + "\"}";
    }

    @Test
    void loginSucceedsWithTokenExpiryAndUser() throws Exception {
        String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(login("admin", "Admin123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.username").value("admin"))
                .andExpect(jsonPath("$.user.displayName").isNotEmpty())
                .andExpect(jsonPath("$.user.roles[0]").value("ADMIN"))
                .andExpect(jsonPath("$.user.roles.length()").value(1))
                .andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<String>read(json, "$.token")).isNotBlank();
        Instant expiresAt = Instant.parse(JsonPath.read(json, "$.expiresAt"));
        assertThat(Duration.between(Instant.now(), expiresAt)).isBetween(Duration.ofHours(7).plusMinutes(55),
                Duration.ofHours(8).plusMinutes(1));
    }

    @Test
    void wrongPasswordIs401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login("admin", "nope")))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Invalid credentials\"}", true));
    }

    @Test
    void unknownUserIs401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login("ghost", "x")))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Invalid credentials\"}", true));
    }

    @Test
    void emptyLoginBodyIs401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Invalid credentials\"}", true));
    }

    @Test
    void meReturnsTheAuthenticatedUser() throws Exception {
        mvc.perform(get("/api/auth/me").header("Authorization", TestAuth.bearer(mvc, "analyst", "Analyst123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("analyst"))
                .andExpect(jsonPath("$.displayName").isNotEmpty())
                .andExpect(jsonPath("$.roles[0]").value("ANALYST"));
    }

    @Test
    void meWithoutTokenIs401Json() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Unauthorized\"}", true));
    }

    @Test
    void garbageTokenIs401Json() throws Exception {
        mvc.perform(get("/api/claims").header("Authorization", "Bearer not.a.jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Unauthorized\"}", true));
    }

    @Test
    void claimsEndpointsWithoutTokenAre401() throws Exception {
        mvc.perform(post("/api/claims").contentType(MediaType.APPLICATION_JSON).content(CLAIM))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"error\":\"Unauthorized\"}", true));
        mvc.perform(get("/api/claims")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/claims/00000000-0000-0000-0000-000000000000")).andExpect(status().isUnauthorized());
    }

    @Test
    void viewerCannotCreateClaims() throws Exception {
        mvc.perform(post("/api/claims").header("Authorization", TestAuth.bearer(mvc, "viewer", "Viewer123!"))
                        .contentType(MediaType.APPLICATION_JSON).content(CLAIM))
                .andExpect(status().isForbidden())
                .andExpect(content().json("{\"error\":\"Forbidden\"}", true));
    }

    @Test
    void analystAndAdminCanCreateClaims() throws Exception {
        for (String[] u : new String[][] {{"analyst", "Analyst123!"}, {"admin", "Admin123!"}}) {
            mvc.perform(post("/api/claims").header("Authorization", TestAuth.bearer(mvc, u[0], u[1]))
                            .contentType(MediaType.APPLICATION_JSON).content(CLAIM))
                    .andExpect(status().isCreated());
        }
    }

    @Test
    void viewerCanReadList() throws Exception {
        mvc.perform(get("/api/claims").header("Authorization", TestAuth.bearer(mvc, "viewer", "Viewer123!")))
                .andExpect(status().isOk());
    }

    @Test
    void createdByComesFromTheToken() throws Exception {
        String auth = TestAuth.bearer(mvc, "analyst", "Analyst123!");
        String body = mvc.perform(post("/api/claims").header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"c-by\",\"text\":\"refund invoice\",\"createdBy\":\"mallory\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.createdBy").value("analyst"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");
        mvc.perform(get("/api/claims/" + id).header("Authorization", TestAuth.bearer(mvc, "viewer", "Viewer123!")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.createdBy").value("analyst"));
    }
}
