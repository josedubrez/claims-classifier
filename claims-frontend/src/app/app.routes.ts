import { Routes } from '@angular/router';
import { authenticatedGuard, guestGuard, roleGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in - JLD Claims',
    loadComponent: () => import('./features/login/login').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authenticatedGuard],
    loadComponent: () => import('./shell/app-shell').then((m) => m.AppShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'claims' },
      {
        path: 'claims',
        title: 'Claims - JLD Claims',
        loadComponent: () => import('./features/claims/claims-list').then((m) => m.ClaimsListComponent),
      },
      {
        path: 'claims/new',
        canActivate: [roleGuard('ADMIN', 'ANALYST')],
        title: 'New claim - JLD Claims',
        loadComponent: () => import('./features/claims/claim-new').then((m) => m.ClaimNewComponent),
      },
      {
        path: 'claims/:id',
        title: 'Claim details - JLD Claims',
        loadComponent: () => import('./features/claims/claim-detail').then((m) => m.ClaimDetailComponent),
      },
      {
        path: 'forbidden',
        title: 'Access denied - JLD Claims',
        loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.ForbiddenComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'claims' },
];
