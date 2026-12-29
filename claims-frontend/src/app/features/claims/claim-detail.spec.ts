import { provideHttpClient } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Claim } from '../../claims-api';
import { APP_LOCALE, registerSpanishLocale } from '../../core/locale';
import { ClaimDetailComponent } from './claim-detail';

registerSpanishLocale();

const CLAIM: Claim = {
  id: 'c-1',
  status: 'CLASSIFIED',
  customerId: 'cust-9',
  customerTier: 'ENTERPRISE',
  text: 'Charged twice',
  moduleCode: 'BILLING',
  claimType: 'BILLING',
  priority: 'P0',
  justification: 'Enterprise customer with an active billing incident',
  activeIncidents: [{ id: 'INC-1', moduleCode: 'BILLING', title: 'Gateway degraded', severity: 'HIGH' }],
  availableActions: [
    { actionCode: 'REFUND', description: 'Refund the invoice', requiresApproval: true, missingParams: ['invoiceId'] },
    { actionCode: 'NOTIFY', description: 'Notify the customer', requiresApproval: false, missingParams: [] },
  ],
  createdAt: '2026-05-01T10:00:00Z',
  createdBy: 'analyst',
};

describe('ClaimDetailComponent', () => {
  let settle: () => Promise<void>;
  let fixture: ComponentFixture<ClaimDetailComponent>;
  let http: HttpTestingController;
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClaimDetailComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: APP_LOCALE },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClaimDetailComponent);
    settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
    };
    fixture.componentRef.setInput('id', 'c-1');
    fixture.detectChanges();
    await settle();
  });

  it('renders classification, justification, incidents and action cards', async () => {
    http.expectOne('/api/claims/c-1').flush(CLAIM);
    await settle();
    fixture.detectChanges();

    expect(root().textContent).toContain('BILLING');
    expect(root().textContent).toContain('Facturación');
    expect(root().textContent).toContain('Empresarial');
    expect(root().textContent).toContain('Alta');
    expect(root().textContent).toContain('Clasificado');
    expect(root().textContent).toContain('1 may 2026, ');
    expect(root().textContent).toContain('por analyst');
    expect(root().querySelector('app-priority-chip span')?.getAttribute('title')).toBe('Prioridad Crítica');
    expect(root().querySelector('[data-testid="justification"]')?.textContent).toContain('active billing incident');
    expect(root().textContent).toContain('Gateway degraded');
    const cards = root().querySelectorAll('[data-testid="action-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Requiere aprobación');
    expect(cards[0].querySelector('[data-testid="missing-params"]')?.textContent).toContain('invoiceId');
    expect(cards[1].textContent).not.toContain('Requiere aprobación');
    expect(cards[1].querySelector('[data-testid="missing-params"]')).toBeNull();
    expect(root().querySelector('[data-testid="suggestions-note"]')?.textContent).toContain('Solo sugerencias');
  });

  it('shows a not-found message on 404', async () => {
    http.expectOne('/api/claims/c-1').flush({}, { status: 404, statusText: 'Not Found' });
    await settle();
    fixture.detectChanges();

    expect(root().querySelector('[role="alert"]')?.textContent).toContain('No encontrado');
  });
});
