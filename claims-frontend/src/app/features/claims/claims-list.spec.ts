import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { provideRouter } from '@angular/router';
import { ClaimPage, ClaimSummary } from '../../claims-api';
import { makeSession, storeSession } from '../../core/auth/testing';
import { APP_LOCALE, registerSpanishLocale } from '../../core/locale';
import { SpanishPaginatorIntl } from '../../core/paginator-intl.es';
import { ClaimsListComponent } from './claims-list';

registerSpanishLocale();

function summary(n: number, overrides: Partial<ClaimSummary> = {}): ClaimSummary {
  return {
    id: 'aaaaaaaa-0000-0000-0000-00000000000' + n,
    status: 'CLASSIFIED',
    customerId: 'cust-' + n,
    customerTier: 'PREMIUM',
    moduleCode: 'BILLING',
    claimType: 'BILLING',
    priority: 'P1',
    createdAt: '2026-05-01T10:00:00Z',
    createdBy: 'analyst',
    ...overrides,
  };
}

function page(items: ClaimSummary[], total = items.length): ClaimPage {
  return { items, page: 0, size: 10, total };
}

describe('ClaimsListComponent', () => {
  let settle: () => Promise<void>;
  let fixture: ComponentFixture<ClaimsListComponent>;
  let http: HttpTestingController;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = (testId: string): string => root().querySelector('[data-testid="' + testId + '"]')!.textContent!.trim();

  function pending(size: number): TestRequest {
    return http.expectOne((r) => r.url === '/api/claims' && r.params.get('size') === String(size));
  }

  async function setup(roles: Parameters<typeof makeSession>[0] = ['ADMIN']): Promise<void> {
    window.sessionStorage.clear();
    storeSession(makeSession(roles));
    await TestBed.configureTestingModule({
      imports: [ClaimsListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: APP_LOCALE },
        { provide: MatPaginatorIntl, useClass: SpanishPaginatorIntl },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClaimsListComponent);
    settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
    };
    fixture.detectChanges();
    await settle();
  }

  async function flush(table: ClaimPage, sample: ClaimPage = table): Promise<void> {
    pending(10).flush(table);
    pending(100).flush(sample);
    await settle();
    fixture.detectChanges();
  }

  it('shows a loading state while the first page is pending', async () => {
    await setup();

    expect(root().querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(root().querySelector('table')).toBeNull();
    pending(10);
    pending(100);
  });

  it('renders rows with priority chips and status badges', async () => {
    await setup();

    await flush(page([summary(1), summary(2, { priority: 'P0', status: 'NEEDS_REVIEW' })], 2));

    const rows = root().querySelectorAll('tr[mat-row]');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('cust-1');
    expect(rows[0].textContent).toContain('BILLING');
    expect(rows[0].textContent).toContain('analyst');
    expect(rows[0].textContent).toContain('Clasificado');
    expect(rows[0].textContent).toContain('Facturación');
    expect(rows[0].textContent).toContain('Premium');
    expect(rows[0].textContent).toContain('1 may 2026, ');
    expect(rows[0].querySelector('app-priority-chip span')?.getAttribute('title')).toBe('Prioridad Alta');
    expect(rows[1].querySelector('app-priority-chip')?.textContent?.trim()).toBe('P0');
    expect(rows[1].textContent).toContain('Requiere revisión');
    expect(root().querySelector('mat-paginator')).not.toBeNull();
    expect(root().querySelector('mat-paginator')?.textContent).toContain('Elementos por página');
    expect(root().querySelector('mat-paginator')?.textContent).toContain('1 – 2 de 2');
  });

  it('computes the stat cards from the sample and the total from the API', async () => {
    await setup();

    await flush(
      page([summary(1)], 42),
      page(
        [
          summary(1, { priority: 'P0' }),
          summary(2, { priority: 'P0', status: 'FAILED' }),
          summary(3, { priority: 'P2' }),
          summary(4, { priority: null, status: 'NEEDS_REVIEW' }),
        ],
        42,
      ),
    );

    expect(text('stat-total')).toBe('42');
    expect(text('stat-P0')).toBe('2');
    expect(text('stat-P1')).toBe('0');
    expect(text('stat-P2')).toBe('1');
    expect(text('stat-P3')).toBe('0');
    expect(text('stat-CLASSIFIED')).toBe('2');
    expect(text('stat-FAILED')).toBe('1');
    expect(text('stat-NEEDS_REVIEW')).toBe('1');
  });

  it('requests the next page when the paginator changes', async () => {
    await setup();
    await flush(page([summary(1)], 30));

    (root().querySelector('.mat-mdc-paginator-navigation-next') as HTMLButtonElement).click();
    await settle();

    const call = http.expectOne((r) => r.url === '/api/claims' && r.params.get('page') === '1');
    expect(call.request.params.get('size')).toBe('10');
    call.flush({ items: [], page: 1, size: 10, total: 30 });
  });

  it('shows an empty state with a create call to action for analysts', async () => {
    await setup(['ANALYST']);

    await flush(page([]));

    expect(root().textContent).toContain('Aún no hay reclamos');
    expect(root().querySelector('a[href="/claims/new"]')).not.toBeNull();
  });

  it('never offers a new claim to a VIEWER', async () => {
    await setup(['VIEWER']);

    await flush(page([]));

    expect(root().querySelector('a[href="/claims/new"]')).toBeNull();
    expect(root().textContent).not.toContain('Nuevo reclamo');
  });

  it('shows a friendly forbidden message on 403', async () => {
    await setup();

    pending(10).flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    pending(100).flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    await settle();
    fixture.detectChanges();

    const alert = root().querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Acceso denegado');
    expect(root().querySelector('table')).toBeNull();
  });

  it('shows an error state with retry on server failure and reloads on retry', async () => {
    await setup();

    pending(10).flush({}, { status: 500, statusText: 'Server Error' });
    pending(100).flush(page([]));
    await settle();
    fixture.detectChanges();
    expect(root().querySelector('[role="alert"]')?.textContent).toContain('Error inesperado (500)');

    const retry = Array.from(root().querySelectorAll('button')).find((b) => b.textContent?.includes('Reintentar'))!;
    retry.click();
    await settle();

    pending(10).flush(page([summary(1)]));
    pending(100).flush(page([summary(1)]));
    await settle();
    fixture.detectChanges();
    expect(root().querySelectorAll('tr[mat-row]').length).toBe(1);
  });
});
