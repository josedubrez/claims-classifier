import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, Role, Session } from './auth.model';

export const SESSION_STORAGE_KEY = 'claims.session';

function readStoredSession(): Session | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const session = JSON.parse(raw) as Session;
    const valid =
      typeof session.token === 'string' &&
      session.user !== undefined &&
      Array.isArray(session.user.roles) &&
      Date.parse(session.expiresAt) > Date.now();
    if (!valid) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly current = signal<Session | null>(readStoredSession());

  readonly session = this.current.asReadonly();
  readonly token = computed(() => this.current()?.token ?? null);
  readonly user = computed(() => this.current()?.user ?? null);
  readonly isAuthenticated = computed(() => this.current() !== null);
  readonly canCreateClaims = computed(() => this.hasAnyRole(['ADMIN', 'ANALYST']));

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', request).pipe(
      tap((response) => {
        const session: Session = {
          token: response.token,
          expiresAt: response.expiresAt,
          user: response.user,
        };
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        this.current.set(session);
      }),
    );
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    const user = this.current()?.user;
    return !!user && roles.some((role) => user.roles.includes(role));
  }

  clear(): void {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    this.current.set(null);
  }

  logout(): Promise<boolean> {
    this.clear();
    return this.router.navigate(['/login']);
  }

  expire(returnUrl: string): Promise<boolean> {
    this.clear();
    return this.router.navigate(['/login'], {
      queryParams: { sessionExpired: 1, returnUrl },
    });
  }
}
