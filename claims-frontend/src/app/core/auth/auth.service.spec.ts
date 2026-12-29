import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginResponse } from './auth.model';
import { AuthService, SESSION_STORAGE_KEY } from './auth.service';
import { makeSession, storeSession } from './testing';

const RESPONSE: LoginResponse = {
  token: 'jwt-abc',
  tokenType: 'Bearer',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  user: { username: 'analyst', displayName: 'Ana Analyst', roles: ['ANALYST'] },
};

describe('AuthService', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  function setup(): { auth: AuthService; http: HttpTestingController } {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  }

  it('starts unauthenticated when nothing is stored', () => {
    const { auth } = setup();

    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.token()).toBeNull();
    expect(auth.user()).toBeNull();
    expect(auth.canCreateClaims()).toBe(false);
  });

  it('posts credentials, stores the token in sessionStorage and exposes the user', () => {
    const { auth, http } = setup();

    auth.login({ username: 'analyst', password: 'Analyst123!' }).subscribe();

    const call = http.expectOne('/api/auth/login');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual({ username: 'analyst', password: 'Analyst123!' });
    call.flush(RESPONSE);

    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.token()).toBe('jwt-abc');
    expect(auth.user()?.displayName).toBe('Ana Analyst');
    expect(JSON.parse(window.sessionStorage.getItem(SESSION_STORAGE_KEY)!).token).toBe('jwt-abc');
    http.verify();
  });

  it('keeps the previous state when the login fails', () => {
    const { auth, http } = setup();
    let status = 0;

    auth.login({ username: 'x', password: 'y' }).subscribe({ error: (e) => (status = e.status) });
    http.expectOne('/api/auth/login').flush({ error: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(auth.isAuthenticated()).toBe(false);
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('restores a stored, unexpired session', () => {
    storeSession(makeSession(['VIEWER']));

    const { auth } = setup();

    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.hasAnyRole(['VIEWER'])).toBe(true);
    expect(auth.hasAnyRole(['ADMIN', 'ANALYST'])).toBe(false);
  });

  it('discards an expired stored session', () => {
    storeSession(makeSession(['ADMIN'], { expiresAt: new Date(Date.now() - 1000).toISOString() }));

    const { auth } = setup();

    expect(auth.isAuthenticated()).toBe(false);
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('discards a corrupted stored session', () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, '{not json');

    expect(setup().auth.isAuthenticated()).toBe(false);
  });

  it('lets ADMIN and ANALYST create claims but not VIEWER', () => {
    for (const [role, expected] of [['ADMIN', true], ['ANALYST', true], ['VIEWER', false]] as const) {
      window.sessionStorage.clear();
      storeSession(makeSession([role]));
      TestBed.resetTestingModule();

      expect(setup().auth.canCreateClaims()).toBe(expected);
    }
  });

  it('logs out: clears storage and signals, then navigates to /login', async () => {
    storeSession(makeSession());
    const { auth } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await auth.logout();

    expect(auth.isAuthenticated()).toBe(false);
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
