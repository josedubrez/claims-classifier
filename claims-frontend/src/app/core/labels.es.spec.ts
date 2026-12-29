import { registerSpanishLocale } from './locale';
import { formatDate } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { describeError } from './http-error';
import {
  DATE_TIME_FORMAT,
  claimTypeLabel,
  pageTitle,
  priorityLabel,
  roleDescription,
  roleLabel,
  severityLabel,
  statusLabel,
  tierLabel,
} from './labels.es';
import { ClaimTypeLabelPipe, RoleLabelPipe, StatusLabelPipe, TierLabelPipe } from './labels.pipes';
import { SpanishPaginatorIntl } from './paginator-intl.es';

describe('label mapping', () => {
  it('maps roles', () => {
    expect(roleLabel('ADMIN')).toBe('Administrador');
    expect(roleLabel('ANALYST')).toBe('Analista');
    expect(roleLabel('VIEWER')).toBe('Visor');
    expect(roleDescription('VIEWER')).toBe('Solo lectura');
  });

  it('maps statuses', () => {
    expect(['RECEIVED', 'PROCESSING', 'CLASSIFIED', 'NEEDS_REVIEW', 'FAILED'].map(statusLabel)).toEqual([
      'Recibido',
      'Procesando',
      'Clasificado',
      'Requiere revisión',
      'Fallido',
    ]);
  });

  it('maps claim types', () => {
    expect(
      ['BILLING', 'TECHNICAL_FAULT', 'ACCESS', 'DATA_QUALITY', 'FEATURE_REQUEST', 'OTHER'].map(claimTypeLabel),
    ).toEqual(['Facturación', 'Falla técnica', 'Acceso', 'Calidad de datos', 'Solicitud de mejora', 'Otro']);
  });

  it('maps tiers, priorities and severities', () => {
    expect(['STANDARD', 'PREMIUM', 'ENTERPRISE'].map(tierLabel)).toEqual(['Estándar', 'Premium', 'Empresarial']);
    expect(['P0', 'P1', 'P2', 'P3'].map(priorityLabel)).toEqual(['Crítica', 'Alta', 'Media', 'Baja']);
    expect(severityLabel('high')).toBe('Alta');
  });

  it('falls back to the raw code for unknown values and to empty for null', () => {
    expect(claimTypeLabel('DUPLICATE_CHARGE')).toBe('DUPLICATE_CHARGE');
    expect(statusLabel(null)).toBe('');
  });

  it('exposes the mappings as pipes', () => {
    expect(new RoleLabelPipe().transform('ANALYST')).toBe('Analista');
    expect(new StatusLabelPipe().transform('FAILED')).toBe('Fallido');
    expect(new ClaimTypeLabelPipe().transform('ACCESS')).toBe('Acceso');
    expect(new TierLabelPipe().transform('ENTERPRISE')).toBe('Empresarial');
  });

  it('builds page titles with the brand', () => {
    expect(pageTitle('Reclamos')).toBe('Reclamos - Claims Classifier');
  });
});

describe('Spanish date formatting', () => {
  it('formats date and time with abbreviated Spanish month', () => {
    registerSpanishLocale();

    expect(formatDate('2026-12-29T18:07:00', DATE_TIME_FORMAT, 'es')).toBe('29 dic 2026, 18:07');
  });
});

describe('describeError', () => {
  const http = (status: number): HttpErrorResponse => new HttpErrorResponse({ status });

  it('maps 403 with the action phrase', () => {
    const result = describeError(http(403), 'createClaims');

    expect(result.forbidden).toBe(true);
    expect(result.title).toBe('Acceso denegado');
    expect(result.message).toBe('Tu rol no te permite crear reclamos. Pide acceso a un administrador.');
  });

  it('maps 404, 502, network and generic errors', () => {
    expect(describeError(http(404), 'viewClaim').title).toBe('No encontrado');
    expect(describeError(http(502), 'createClaims').message).toBe(
      'El reclamo se guardó pero no pudo procesarse (servicio de dominio no disponible).',
    );
    expect(describeError(http(0), 'viewClaims').title).toBe('No se pudo conectar con el servidor');
    expect(describeError(http(500), 'viewClaims').message).toBe('Error inesperado (500).');
    expect(describeError(new Error('x'), 'viewClaims').message).toBe('Error inesperado.');
  });

  it('distinguishes invalid credentials from an expired session on 401', () => {
    expect(describeError(http(401), 'signIn').message).toBe('Usuario o contraseña incorrectos.');
    expect(describeError(http(401), 'viewClaims').message).toBe('Tu sesión expiró. Inicia sesión de nuevo.');
  });
});

describe('SpanishPaginatorIntl', () => {
  it('replaces the default Material paginator intl', () => {
    TestBed.configureTestingModule({ providers: [{ provide: MatPaginatorIntl, useClass: SpanishPaginatorIntl }] });
    const intl = TestBed.inject(MatPaginatorIntl);

    expect(intl.itemsPerPageLabel).toBe('Elementos por página:');
    expect(intl.nextPageLabel).toBe('Página siguiente');
    expect(intl.previousPageLabel).toBe('Página anterior');
    expect(intl.firstPageLabel).toBe('Primera página');
    expect(intl.lastPageLabel).toBe('Última página');
  });

  it('formats the range label in Spanish', () => {
    const intl = new SpanishPaginatorIntl();

    expect(intl.getRangeLabel(0, 10, 42)).toBe('1 – 10 de 42');
    expect(intl.getRangeLabel(4, 10, 42)).toBe('41 – 42 de 42');
    expect(intl.getRangeLabel(0, 10, 0)).toBe('0 de 0');
  });
});
