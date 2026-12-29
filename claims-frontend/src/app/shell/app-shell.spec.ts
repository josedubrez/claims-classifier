import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { makeSession, storeSession } from '../core/auth/testing';
import { AppShellComponent } from './app-shell';

describe('AppShellComponent', () => {
  async function render(roles: Parameters<typeof makeSession>[0]): Promise<HTMLElement> {
    window.sessionStorage.clear();
    storeSession(makeSession(roles));
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppShellComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the display name and role of the signed-in user', async () => {
    const el = await render(['ANALYST']);

    expect(el.querySelector('[data-testid="display-name"]')?.textContent).toContain('Ada Admin');
    expect(el.querySelector('app-user-menu')?.textContent).toContain('ANALYST');
    expect(el.querySelector('app-brand-mark')).not.toBeNull();
  });

  it('offers New claim to ADMIN and ANALYST', async () => {
    for (const role of ['ADMIN', 'ANALYST'] as const) {
      TestBed.resetTestingModule();
      const el = await render([role]);
      expect(el.querySelector('nav a[href="/claims/new"]')).not.toBeNull();
    }
  });

  it('hides New claim from VIEWER', async () => {
    const el = await render(['VIEWER']);

    expect(el.querySelector('nav a[href="/claims/new"]')).toBeNull();
    expect(el.querySelector('nav a[href="/claims"]')).not.toBeNull();
  });
});
