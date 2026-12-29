import { Session } from './auth.model';
import { SESSION_STORAGE_KEY } from './auth.service';

export function makeSession(roles: Session['user']['roles'] = ['ADMIN'], overrides: Partial<Session> = {}): Session {
  return {
    token: 'tok-123',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    user: { username: 'admin', displayName: 'Ada Admin', roles },
    ...overrides,
  };
}

export function storeSession(session: Session): void {
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}
