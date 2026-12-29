import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Claim } from '../../claims-api';
import { ClaimDetailComponent } from './claim-detail';

const CLAIM: Claim = {
  id: 'c-1',
  status: 'CLASSIFIED',
  customerId: 'cust-9',
  customerTier: 'ENTERPRISE',
  text: 'Charged twice',
  moduleCode: 'BILLING',
  claimType: 'DUPLICATE_CHARGE',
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
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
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
    expect(root().querySelector('[data-testid="justification"]')?.textContent).toContain('active billing incident');
    expect(root().textContent).toContain('Gateway degraded');
    const cards = root().querySelectorAll('[data-testid="action-card"]');
    expect(cards.length).toBe(2);
    expect(cards[0].textContent).toContain('Requires approval');
    expect(cards[0].querySelector('[data-testid="missing-params"]')?.textContent).toContain('invoiceId');
    expect(cards[1].textContent).not.toContain('Requires approval');
    expect(cards[1].querySelector('[data-testid="missing-params"]')).toBeNull();
    expect(root().querySelector('[data-testid="suggestions-note"]')?.textContent).toContain('Suggestions only');
  });

  it('shows a not-found message on 404', async () => {
    http.expectOne('/api/claims/c-1').flush({}, { status: 404, statusText: 'Not Found' });
    await settle();
    fixture.detectChanges();

    expect(root().querySelector('[role="alert"]')?.textContent).toContain('Not found');
  });
});
