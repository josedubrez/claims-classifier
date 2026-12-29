export type Role = 'ADMIN' | 'ANALYST' | 'VIEWER';

export interface AuthUser {
  username: string;
  displayName: string;
  roles: Role[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
  user: AuthUser;
}

export interface Session {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface SeedUser {
  username: string;
  password: string;
  role: Role;
  description: string;
}

export const SEED_USERS: readonly SeedUser[] = [
  { username: 'admin', password: 'Admin123!', role: 'ADMIN', description: 'Full access' },
  { username: 'analyst', password: 'Analyst123!', role: 'ANALYST', description: 'Create and read claims' },
  { username: 'viewer', password: 'Viewer123!', role: 'VIEWER', description: 'Read-only' },
];
