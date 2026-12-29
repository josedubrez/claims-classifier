import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { makeSession, storeSession } from '../core/auth/testing';
import { AuthService } from '../core/auth/auth.service';
import { AppShellComponent } from './app-shell';

describe('AppShellComponent', () => {
  async function renderFixture(roles: Parameters<typeof makeSession>[0]) {
    window.sessionStorage.clear();
    storeSession(makeSession(roles));
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppShellComponent);
    await fixture.whenStable();
    return fixture;
  }

  async function render(roles: Parameters<typeof makeSession>[0]): Promise<HTMLElement> {
    return (await renderFixture(roles)).nativeElement as HTMLElement;
  }

  it('shows the display name and role of the signed-in user', async () => {
    const el = await render(['ANALYST']);

    expect(el.querySelector('[data-testid="display-name"]')?.textContent).toContain('Ada Admin');
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Navegación principal');
    expect(el.querySelector('nav a[href="/claims"]')?.textContent).toContain('Reclamos');
    expect(el.querySelector('app-user-menu')?.textContent).toContain('Analista');
    expect(el.querySelector('app-brand-mark')).not.toBeNull();
  });

  it('offers the new claim link to ADMIN and ANALYST', async () => {
    for (const role of ['ADMIN', 'ANALYST'] as const) {
      TestBed.resetTestingModule();
      const el = await render([role]);
      expect(el.querySelector('nav a[href="/claims/new"]')).not.toBeNull();
    }
  });

  it('hides the new claim link from VIEWER', async () => {
    const el = await render(['VIEWER']);

    expect(el.querySelector('nav a[href="/claims/new"]')).toBeNull();
    expect(el.querySelector('nav a[href="/claims"]')).not.toBeNull();
  });

  it('has no desktop header band; only a mobile-only drawer trigger bar', async () => {
    const el = await render(['ANALYST']);
    const headers = Array.from(el.querySelectorAll('header'));

    expect(headers.length).toBe(1);
    expect(headers[0].classList.contains('lg:hidden')).toBe(true);
    expect(headers[0].querySelector('app-user-menu')).toBeNull();
  });

  it('pins the user block at the bottom of the sidebar with the role under the name', async () => {
    const el = await render(['ANALYST']);
    const aside = el.querySelector('aside') as HTMLElement;
    const menu = aside.querySelector('app-user-menu') as HTMLElement;

    expect(aside.lastElementChild?.contains(menu)).toBe(true);
    const name = menu.querySelector('[data-testid="display-name"]') as HTMLElement;
    const role = menu.querySelector('[data-testid="user-role"]') as HTMLElement;
    expect(name.textContent).toContain('Ada Admin');
    expect(role.textContent?.trim()).toBe('Analista');
    expect(name.parentElement).toBe(role.parentElement);
    expect(name.compareDocumentPosition(role) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(menu.querySelector('[data-testid="username"]')?.textContent).toContain('admin');
    expect(aside.textContent).toContain('Solo sugerencias. No se ejecuta nada automáticamente.');
  });

  it('opens the user menu, toggles the theme entry and signs out', async () => {
    const logout = vi.spyOn(AuthService.prototype, 'logout').mockResolvedValue(true);
    const fixture = await renderFixture(['ANALYST']);
    const trigger = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="user-menu-trigger"]',
    ) as HTMLButtonElement;

    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const items = Array.from(document.querySelectorAll('[role="menuitem"]'));
    expect(items.map((i) => i.textContent?.trim())).toEqual(
      expect.arrayContaining([expect.stringContaining('modo'), expect.stringContaining('Cerrar sesión')]),
    );
    (items.find((i) => i.textContent?.includes('Cerrar sesión')) as HTMLElement).click();
    expect(logout).toHaveBeenCalledTimes(1);
    logout.mockRestore();
  });
});
