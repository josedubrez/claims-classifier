import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from '../../core/auth/auth.interceptor';
import { AuthService } from '../../core/auth/auth.service';
import { LoginComponent } from './login';

@Component({ template: '' })
class BlankComponent {}

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let http: HttpTestingController;
  let router: Router;

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const input = (id: string): HTMLInputElement => root().querySelector('#' + id) as HTMLInputElement;

  async function type(id: string, value: string): Promise<void> {
    const el = input(id);
    el.value = value;
    el.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    root().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    window.sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'claims', component: BlankComponent },
          { path: 'claims/new', component: BlankComponent },
        ]),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(LoginComponent);
    await fixture.whenStable();
  });

  it('lists the three seeded test users with their passwords', () => {
    const rows = Array.from(root().querySelectorAll('[data-testid="seed-users"] li')).map((li) =>
      li.textContent!.replace(/\s+/g, ' ').trim(),
    );

    expect(rows.length).toBe(3);
    expect(rows[0]).toContain('admin');
    expect(rows[0]).toContain('Admin123!');
    expect(rows[0]).toContain('Administrador');
    expect(rows[0]).toContain('Acceso total');
    expect(rows[1]).toContain('analyst');
    expect(rows[1]).toContain('Analyst123!');
    expect(rows[1]).toContain('Analista');
    expect(rows[1]).toContain('Crear y consultar reclamos');
    expect(rows[2]).toContain('viewer');
    expect(rows[2]).toContain('Viewer123!');
    expect(rows[2]).toContain('Visor');
    expect(rows[2]).toContain('Solo lectura');
  });

  it('fills the form from a hint row', async () => {
    (root().querySelectorAll('[data-testid="seed-users"] button')[2] as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(input('username').value).toBe('viewer');
    expect(input('password').value).toBe('Viewer123!');
  });

  it('does not call the API when the form is empty and flags the required fields', async () => {
    await submit();

    http.expectNone('/api/auth/login');
    expect(root().querySelectorAll('mat-error').length).toBe(2);
  });

  it('logs in, stores the session and navigates to /claims', async () => {
    await type('username', 'analyst');
    await type('password', 'Analyst123!');

    await submit();
    const call = http.expectOne('/api/auth/login');
    expect(call.request.body).toEqual({ username: 'analyst', password: 'Analyst123!' });
    call.flush({
      token: 't',
      tokenType: 'Bearer',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      user: { username: 'analyst', displayName: 'Ana', roles: ['ANALYST'] },
    });
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
    expect(router.url).toBe('/claims');
  });

  it('shows the loading state while the request is pending', async () => {
    await type('username', 'admin');
    await type('password', 'Admin123!');

    await submit();
    const button = root().querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Iniciando sesión');
    http.expectOne('/api/auth/login');
  });

  it('shows an accessible error on bad credentials and stays on the page', async () => {
    await type('username', 'admin');
    await type('password', 'wrong');

    await submit();
    http.expectOne('/api/auth/login').flush({ error: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    const alert = root().querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Usuario o contraseña incorrectos.');
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect((root().querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false);
    expect(router.url).not.toContain('/claims');
  });

  it('labels both fields', () => {
    const labels = Array.from(root().querySelectorAll('mat-label')).map((l) => l.textContent?.trim());

    expect(labels).toEqual(['Usuario', 'Contraseña']);
  });
});
