/**
 * Central place for every Spanish display string that depends on API codes.
 * The API contract stays in English (enum codes, error bodies); the UI maps
 * those codes to Spanish labels here. Unknown codes fall back to the raw value.
 */
import type { ClaimStatus, CustomerTier, Priority } from '../claims-api';
import type { Role } from './auth/auth.model';

export const BRAND_NAME = 'Claims Classifier';

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  ANALYST: 'Analista',
  VIEWER: 'Visor',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: 'Acceso total',
  ANALYST: 'Crear y consultar reclamos',
  VIEWER: 'Solo lectura',
};

export const STATUS_LABELS: Record<ClaimStatus, string> = {
  RECEIVED: 'Recibido',
  PROCESSING: 'Procesando',
  CLASSIFIED: 'Clasificado',
  NEEDS_REVIEW: 'Requiere revisión',
  FAILED: 'Fallido',
};

export const CLAIM_TYPE_LABELS: Record<string, string> = {
  BILLING: 'Facturación',
  TECHNICAL_FAULT: 'Falla técnica',
  ACCESS: 'Acceso',
  DATA_QUALITY: 'Calidad de datos',
  FEATURE_REQUEST: 'Solicitud de mejora',
  OTHER: 'Otro',
};

export const TIER_LABELS: Record<CustomerTier, string> = {
  STANDARD: 'Estándar',
  PREMIUM: 'Premium',
  ENTERPRISE: 'Empresarial',
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  P0: 'Crítica',
  P1: 'Alta',
  P2: 'Media',
  P3: 'Baja',
};

export const SEVERITY_LABELS: Record<string, string> = {
  CRITICAL: 'Crítica',
  HIGH: 'Alta',
  MEDIUM: 'Media',
  LOW: 'Baja',
};

/** Document titles per page (the brand suffix is added by `pageTitle`). */
export const PAGE_TITLES = {
  login: 'Iniciar sesión',
  claims: 'Reclamos',
  newClaim: 'Nuevo reclamo',
  claimDetail: 'Detalle del reclamo',
  forbidden: 'Acceso denegado',
} as const;

export function pageTitle(title: string): string {
  return title + ' - ' + BRAND_NAME;
}

/** Date/time display format; combined with LOCALE_ID 'es' gives e.g. "29 dic 2026, 18:07". */
export const DATE_TIME_FORMAT = 'd MMM y, HH:mm';

function lookup<T extends string>(map: Record<T, string>, code: string | null | undefined): string {
  if (code === null || code === undefined || code === '') {
    return '';
  }
  return (map as Record<string, string>)[code] ?? code;
}

export const roleLabel = (role: string | null | undefined): string => lookup(ROLE_LABELS, role);
export const roleDescription = (role: string | null | undefined): string => lookup(ROLE_DESCRIPTIONS, role);
export const statusLabel = (status: string | null | undefined): string => lookup(STATUS_LABELS, status);
export const claimTypeLabel = (type: string | null | undefined): string => lookup(CLAIM_TYPE_LABELS, type);
export const tierLabel = (tier: string | null | undefined): string => lookup(TIER_LABELS, tier);
export const priorityLabel = (priority: string | null | undefined): string => lookup(PRIORITY_LABELS, priority);
export const severityLabel = (severity: string | null | undefined): string =>
  lookup(SEVERITY_LABELS, severity?.toUpperCase());

/** Actions used to build the "your role does not allow you to ..." message. */
export type ErrorAction = 'viewClaim' | 'viewClaims' | 'createClaims' | 'signIn';

export const ERROR_ACTION_PHRASES: Record<ErrorAction, string> = {
  viewClaim: 'ver este reclamo',
  viewClaims: 'ver los reclamos',
  createClaims: 'crear reclamos',
  signIn: 'iniciar sesión',
};

export const ERRORS = {
  forbiddenTitle: 'Acceso denegado',
  forbiddenMessage: (action: ErrorAction): string =>
    'Tu rol no te permite ' + ERROR_ACTION_PHRASES[action] + '. Pide acceso a un administrador.',
  notFoundTitle: 'No encontrado',
  notFoundMessage: 'No pudimos encontrar lo que buscabas.',
  badGatewayTitle: 'Servicio de dominio no disponible',
  badGatewayMessage: 'El reclamo se guardó pero no pudo procesarse (servicio de dominio no disponible).',
  networkTitle: 'No se pudo conectar con el servidor',
  networkMessage: 'No se puede acceder al orquestador. Verifica que el backend esté en ejecución.',
  invalidCredentialsTitle: 'Credenciales incorrectas',
  invalidCredentialsMessage: 'Usuario o contraseña incorrectos.',
  sessionExpiredTitle: 'Sesión expirada',
  sessionExpiredMessage: 'Tu sesión expiró. Inicia sesión de nuevo.',
  genericTitle: 'Algo salió mal',
  genericMessage: (status: number): string =>
    status > 0 ? 'Error inesperado (' + status + ').' : 'Error inesperado.',
} as const;
