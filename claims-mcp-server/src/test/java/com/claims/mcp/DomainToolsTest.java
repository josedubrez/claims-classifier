package com.claims.mcp;

import static org.assertj.core.api.Assertions.assertThat;

import com.claims.contract.ActionInfo;
import org.junit.jupiter.api.Test;

class DomainToolsTest {

    private final DomainTools tools = new DomainTools(new DomainData());

    @Test
    void catalogListsAllModules() {
        assertThat(tools.getModulesCatalog()).extracting("code")
                .containsExactlyInAnyOrder("BILLING", "AUTH", "REPORTS", "API");
    }

    @Test
    void incidentsAreFilteredByModule() {
        assertThat(tools.findActiveIncidentsByModule("api")).extracting("id").containsExactly("INC-102");
        assertThat(tools.findActiveIncidentsByModule("BILLING")).isEmpty();
    }

    @Test
    void billingActionsIncludeRefundWithRequiredParams() {
        var actions = tools.listAvailableActions("BILLING", "P2", "BILLING");
        assertThat(actions).extracting(ActionInfo::actionCode)
                .containsExactlyInAnyOrder("REFUND_REQUEST", "INVOICE_RESEND");
        assertThat(actions).filteredOn(a -> a.actionCode().equals("REFUND_REQUEST"))
                .allMatch(a -> a.requiresApproval() && a.requiredParams().equals(java.util.List.of("invoiceId")));
    }

    @Test
    void urgentFaultOnModuleWithIncidentGetsEscalationActions() {
        var codes = tools.listAvailableActions("API", "P0", "TECHNICAL_FAULT").stream()
                .map(ActionInfo::actionCode).toList();
        assertThat(codes).containsExactlyInAnyOrder("OPEN_INCIDENT_TICKET", "ESCALATE_ONCALL", "LINK_TO_INCIDENT");
    }

    @Test
    void userVisibleTextIsSpanishWhileCodesAndKeywordsStayStable() {
        assertThat(tools.getModulesCatalog()).extracting("name").containsExactly(
                "Facturación y cobros", "Autenticación y acceso", "Reportes", "API pública");
        assertThat(tools.getModulesCatalog()).filteredOn(m -> m.code().equals("BILLING"))
                .allMatch(m -> m.keywords().containsAll(java.util.List.of("invoice", "factura", "refund")));
        assertThat(tools.findActiveIncidentsByModule("API")).extracting("title")
                .containsExactly("Tasa elevada de errores 5xx en el gateway");
        assertThat(tools.listAvailableActions("BILLING", "P2", "BILLING")).extracting(ActionInfo::description)
                .containsExactlyInAnyOrder("Crear una solicitud de reembolso para el cliente",
                        "Reenviar una factura por correo electrónico");
    }
}
