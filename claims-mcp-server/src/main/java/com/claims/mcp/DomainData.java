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
            new ModuleInfo("BILLING", "Facturación y cobros", "Facturas, cargos, reembolsos y pagos",
                    List.of("invoice", "factura", "charge", "cobro", "refund", "reembolso", "payment", "pago")),
            new ModuleInfo("AUTH", "Autenticación y acceso", "Inicio de sesión, contraseñas, permisos y SSO",
                    List.of("login", "password", "contraseña", "access", "acceso", "sso", "locked", "bloqueado")),
            new ModuleInfo("REPORTS", "Reportes", "Tableros, exportaciones y reportes programados",
                    List.of("report", "reporte", "dashboard", "export", "exportar")),
            new ModuleInfo("API", "API pública", "Integraciones, webhooks y errores de la API",
                    List.of("api", "webhook", "timeout", "500", "integration", "integración")));

    private final List<IncidentInfo> incidents = List.of(
            new IncidentInfo("INC-101", "AUTH", "Proveedor SSO degradado", Severity.HIGH),
            new IncidentInfo("INC-102", "API", "Tasa elevada de errores 5xx en el gateway", Severity.CRITICAL));

    private final List<ActionInfo> actions = List.of(
            new ActionInfo("REFUND_REQUEST", "Crear una solicitud de reembolso para el cliente", true, List.of("invoiceId")),
            new ActionInfo("INVOICE_RESEND", "Reenviar una factura por correo electrónico", false, List.of("invoiceId")),
            new ActionInfo("PASSWORD_RESET", "Enviar un enlace de restablecimiento de contraseña", false, List.of("userEmail")),
            new ActionInfo("UNLOCK_ACCOUNT", "Desbloquear una cuenta bloqueada", true, List.of("userEmail")),
            new ActionInfo("OPEN_INCIDENT_TICKET", "Abrir un ticket de ingeniería vinculado al reclamo", false, List.of()),
            new ActionInfo("ESCALATE_ONCALL", "Avisar al ingeniero de guardia", true, List.of()),
            new ActionInfo("LINK_TO_INCIDENT", "Vincular el reclamo a un incidente activo", false, List.of("incidentId")),
            new ActionInfo("REGENERATE_REPORT", "Regenerar un reporte", false, List.of("reportId")));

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
