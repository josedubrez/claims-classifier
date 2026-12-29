import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CanActivateFn, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authenticatedGuard, guestGuard, roleGuard } from './auth.guard';
import { makeSession, storeSession } from './testing';

describe('guards', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function run(guard: CanActivateFn, url = '/claims/new'): boolean | UrlTree {
    return TestBed.runInInjectionContext(() =>
      guard({} as never, { url } as RouterStateSnapshot),
    ) as boolean | UrlTree;
  }

  function signIn(roles: Parameters<typeof makeSession>[0]): void {
    storeSession(makeSession(roles));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  }

  it('authenticatedGuard redirects anonymous users to /login keeping the return url', () => {
    const result = run(authenticatedGuard, '/claims/abc');

    expect(result instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fclaims%2Fabc');
  });

  it('authenticatedGuard lets signed-in users through', () => {
    signIn(['VIEWER']);

    expect(run(authenticatedGuard)).toBe(true);
  });

  it('guestGuard sends signed-in users to /claims and lets guests see /login', () => {
    expect(run(guestGuard)).toBe(true);

    signIn(['ADMIN']);
    const result = run(guestGuard);

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/claims');
  });

  it('roleGuard allows ADMIN and ANALYST on a claim creation route', () => {
    for (const role of ['ADMIN', 'ANALYST'] as const) {
      signIn([role]);
      expect(run(roleGuard('ADMIN', 'ANALYST'))).toBe(true);
    }
  });

  it('roleGuard sends VIEWER to /forbidden', () => {
    signIn(['VIEWER']);

    const result = run(roleGuard('ADMIN', 'ANALYST'));

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/forbidden');
  });

  it('roleGuard sends anonymous users to /login', () => {
    const result = run(roleGuard('ADMIN'));

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });
});
