package com.claims.orchestrator;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

/** Uses its own database so migrations V1..V5 are applied from scratch. */
@SpringBootTest(properties = {
        "claims.mcp.enabled=false",
        "spring.ai.mcp.client.enabled=false",
        "claims.assessor=heuristic",
        "spring.datasource.url=jdbc:h2:mem:flywaycheck;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password="})
@AutoConfigureMockMvc
@Import(ClaimApiTest.Config.class)
class FlywayMigrationTest {

    @Autowired
    DataSource dataSource;
    @Autowired
    MockMvc mvc;

    @Test
    void migrationsV1ToV5AreAppliedInOrderAndSuccessfully() {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        List<String> versions = jdbc.queryForList(
                "SELECT \"version\" FROM \"flyway_schema_history\" WHERE \"success\" = TRUE AND \"version\" IS NOT NULL "
                        + "ORDER BY \"installed_rank\"", String.class);
        assertThat(versions).containsExactly("1", "2", "3", "4", "5");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM \"flyway_schema_history\" WHERE \"success\" = TRUE "
                + "AND \"version\" IS NOT NULL", Integer.class)).isEqualTo(5);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users", Integer.class)).isEqualTo(3);
        assertThat(jdbc.queryForList("SELECT role FROM user_roles ORDER BY role", String.class))
                .containsExactly("ADMIN", "ANALYST", "VIEWER");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM information_schema.columns "
                + "WHERE LOWER(table_name) = 'claims' AND LOWER(column_name) = 'created_by'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void seededUsersCanLogIn() throws Exception {
        String[][] users = {{"admin", "Admin123!", "ADMIN"}, {"analyst", "Analyst123!", "ANALYST"},
                {"viewer", "Viewer123!", "VIEWER"}};
        for (String[] u : users) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"" + u[0] + "\",\"password\":\"" + u[1] + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.user.roles[0]").value(u[2]));
        }
    }

    @Test
    void seededDisplayNamesAreLocalizedByV5() throws Exception {
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        assertThat(jdbc.queryForObject("SELECT display_name FROM users WHERE username = 'admin'", String.class))
                .isEqualTo("Usuario Administrador");
        assertThat(jdbc.queryForObject("SELECT display_name FROM users WHERE username = 'analyst'", String.class))
                .isEqualTo("Usuario Analista");
        assertThat(jdbc.queryForObject("SELECT display_name FROM users WHERE username = 'viewer'", String.class))
                .isEqualTo("Usuario Visor");
        String[][] users = {{"admin", "Admin123!", "Usuario Administrador"},
                {"analyst", "Analyst123!", "Usuario Analista"}, {"viewer", "Viewer123!", "Usuario Visor"}};
        for (String[] u : users) {
            String token = TestAuth.bearer(mvc, u[0], u[1]);
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"username\":\"" + u[0] + "\",\"password\":\"" + u[1] + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.user.displayName").value(u[2]));
            mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/auth/me")
                            .header("Authorization", token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.displayName").value(u[2]));
        }
    }
}
