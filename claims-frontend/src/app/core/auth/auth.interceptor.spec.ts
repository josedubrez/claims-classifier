import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { makeSession, storeSession } from './testing';

@Component({ template: '' })
class BlankComponent {}

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  function setup(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: BlankComponent },
          { path: 'claims', component: BlankComponent },
        ]),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  }

  beforeEach(() => window.sessionStorage.clear());

  it('adds the Bearer token to API requests', () => {
    storeSession(makeSession());
    setup();

    http.get('/api/claims').subscribe();

    const call = controller.expectOne('/api/claims');
    expect(call.request.headers.get('Authorization')).toBe('Bearer tok-123');
    call.flush({});
  });

  it('sends no Authorization header when there is no session', () => {
    setup();

    http.get('/api/claims').subscribe({ error: () => undefined });

    const call = controller.expectOne('/api/claims');
    expect(call.request.headers.has('Authorization')).toBe(false);
    call.flush({});
  });

  it('never attaches the token to the login request', () => {
    storeSession(makeSession());
    setup();

    http.post('/api/auth/login', {}).subscribe();

    const call = controller.expectOne('/api/auth/login');
    expect(call.request.headers.has('Authorization')).toBe(false);
    call.flush({});
  });

  it('does not touch requests outside /api/', () => {
    storeSession(makeSession());
    setup();

    http.get('/assets/x.json').subscribe();

    const call = controller.expectOne('/assets/x.json');
    expect(call.request.headers.has('Authorization')).toBe(false);
    call.flush({});
  });

  it('clears the session and redirects to /login on 401, still surfacing the error', async () => {
    storeSession(makeSession());
    setup();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/claims');
    let status = 0;

    http.get('/api/claims').subscribe({ error: (e) => (status = e.status) });
    controller.expectOne('/api/claims').flush({ error: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await new Promise((resolve) => setTimeout(resolve));

    expect(status).toBe(401);
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(router.url).toContain('/login');
    expect(router.url).toContain('sessionExpired=1');
    expect(router.url).toContain('returnUrl=%2Fclaims');
  });

  it('keeps the session on 403', () => {
    storeSession(makeSession(['VIEWER']));
    setup();
    let status = 0;

    http.post('/api/claims', {}).subscribe({ error: (e) => (status = e.status) });
    controller.expectOne('/api/claims').flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(status).toBe(403);
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
  });
});
