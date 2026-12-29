import { Routes } from '@angular/router';
import { authenticatedGuard, guestGuard, roleGuard } from './core/auth/auth.guard';
import { PAGE_TITLES, pageTitle } from './core/labels.es';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: pageTitle(PAGE_TITLES.login),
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
        title: pageTitle(PAGE_TITLES.claims),
        loadComponent: () => import('./features/claims/claims-list').then((m) => m.ClaimsListComponent),
      },
      {
        path: 'claims/new',
        canActivate: [roleGuard('ADMIN', 'ANALYST')],
        title: pageTitle(PAGE_TITLES.newClaim),
        loadComponent: () => import('./features/claims/claim-new').then((m) => m.ClaimNewComponent),
      },
      {
        path: 'claims/:id',
        title: pageTitle(PAGE_TITLES.claimDetail),
        loadComponent: () => import('./features/claims/claim-detail').then((m) => m.ClaimDetailComponent),
      },
      {
        path: 'forbidden',
        title: pageTitle(PAGE_TITLES.forbidden),
        loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.ForbiddenComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'claims' },
];
