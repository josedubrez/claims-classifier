package com.claims.mcp;

import com.claims.contract.ActionInfo;
import com.claims.contract.IncidentInfo;
import com.claims.contract.ModuleInfo;
import com.claims.contract.Severity;
import java.util.List;
import org.springframework.stereotype.Component;

/** Read-only in-memory sample data. Replace with a real catalog source later. */
@Component
public class DomainData {

    private final List<ModuleInfo> modules = List.of(
            new ModuleInfo("BILLING", "Billing and invoices", "Invoices, charges, refunds and payments",
                    List.of("invoice", "factura", "charge", "cobro", "refund", "reembolso", "payment", "pago")),
            new ModuleInfo("AUTH", "Authentication and access", "Login, passwords, permissions and SSO",
                    List.of("login", "password", "contraseña", "access", "acceso", "sso", "locked", "bloqueado")),
            new ModuleInfo("REPORTS", "Reporting", "Dashboards, exports and scheduled reports",
                    List.of("report", "reporte", "dashboard", "export", "exportar")),
            new ModuleInfo("API", "Public API", "Integrations, webhooks and API errors",
                    List.of("api", "webhook", "timeout", "500", "integration", "integración")));

    private final List<IncidentInfo> incidents = List.of(
            new IncidentInfo("INC-101", "AUTH", "SSO provider degraded", Severity.HIGH),
            new IncidentInfo("INC-102", "API", "Elevated 5xx rate on gateway", Severity.CRITICAL));

    private final List<ActionInfo> actions = List.of(
            new ActionInfo("REFUND_REQUEST", "Create a refund request for the customer", true, List.of("invoiceId")),
            new ActionInfo("INVOICE_RESEND", "Resend an invoice by email", false, List.of("invoiceId")),
            new ActionInfo("PASSWORD_RESET", "Send a password reset link", false, List.of("userEmail")),
            new ActionInfo("UNLOCK_ACCOUNT", "Unlock a locked account", true, List.of("userEmail")),
            new ActionInfo("OPEN_INCIDENT_TICKET", "Open an engineering ticket linked to the claim", false, List.of()),
            new ActionInfo("ESCALATE_ONCALL", "Page the on-call engineer", true, List.of()),
            new ActionInfo("LINK_TO_INCIDENT", "Link the claim to an active incident", false, List.of("incidentId")),
            new ActionInfo("REGENERATE_REPORT", "Regenerate a report", false, List.of("reportId")));

    public List<ModuleInfo> modules() {
        return modules;
    }

    public List<IncidentInfo> incidents() {
        return incidents;
    }

    public List<ActionInfo> actions() {
        return actions;
    }
}
