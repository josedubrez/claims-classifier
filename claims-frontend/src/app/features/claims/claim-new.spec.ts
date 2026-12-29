import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ClaimNewComponent } from './claim-new';

@Component({ template: '' })
class BlankComponent {}

describe('ClaimNewComponent', () => {
  let fixture: ComponentFixture<ClaimNewComponent>;
  let http: HttpTestingController;
  let router: Router;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const tick = async (): Promise<void> => {
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };

  async function fill(id: string, value: string): Promise<void> {
    const el = root().querySelector('#' + id) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
    await tick();
  }

  async function submit(): Promise<void> {
    root().querySelector('form')!.dispatchEvent(new Event('submit'));
    await tick();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClaimNewComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'claims/:id', component: BlankComponent }]),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ClaimNewComponent);
    await tick();
  });

  it('does not call the API while required fields are empty and shows the errors', async () => {
    await submit();

    http.expectNone('/api/claims');
    expect(root().querySelectorAll('mat-error').length).toBe(2);
  });

  it('posts the claim with parsed metadata and opens the detail view', async () => {
    await fill('customerId', ' c-7 ');
    await fill('text', 'Charged twice');
    await fill('metadata', 'invoiceId=F-9');

    await submit();
    const call = http.expectOne('/api/claims');
    expect(call.request.body).toEqual({
      customerId: 'c-7',
      customerTier: 'STANDARD',
      text: 'Charged twice',
      metadata: { invoiceId: 'F-9' },
    });
    call.flush({ id: 'new-1' });
    await tick();
    await tick();

    expect(router.url).toBe('/claims/new-1');
  });

  it('shows a friendly forbidden notice on 403', async () => {
    await fill('customerId', 'c-7');
    await fill('text', 'Charged twice');

    await submit();
    http.expectOne('/api/claims').flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });
    await tick();

    const alert = root().querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Access denied');
    expect(alert?.textContent).toContain('Your role does not allow you to create claims');
    expect(router.url).not.toContain('/claims/');
  });
});
