import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { BrandMarkComponent } from '../shared/brand-mark';
import { UserMenuComponent } from '../shared/user-menu';

@Component({
  selector: 'app-shell',
  host: { '(document:keydown.escape)': 'closeMenu()' },
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    BrandMarkComponent,
    UserMenuComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .nav-link {
        position: relative;
        display: flex;
        min-height: 2.5rem;
        align-items: center;
        gap: 0.75rem;
        padding: 0 0.75rem;
        border-radius: var(--radius-control);
        color: var(--ink-soft);
        font-size: 0.875rem;
        text-decoration: none;
      }

      .nav-link:hover {
        background-color: var(--field);
        color: var(--ink);
      }

      .nav-link mat-icon {
        width: 20px;
        height: 20px;
        font-size: 20px;
      }

      .nav-link-active,
      .nav-link-active:hover {
        background-color: var(--brand-soft);
        color: var(--brand-strong);
        font-weight: 600;
      }

      .nav-link-active::before {
        content: '';
        position: absolute;
        top: 0.5rem;
        bottom: 0.5rem;
        left: 0;
        width: 3px;
        border-radius: 0 2px 2px 0;
        background-color: var(--brand);
      }
    `,
  ],
  template: `
    <div class="flex min-h-screen bg-paper text-ink">
      @if (menuOpen()) {
        <div class="fixed inset-0 z-20 bg-ink opacity-40 lg:hidden" aria-hidden="true" (click)="closeMenu()"></div>
      }

      <aside
        id="app-sidebar"
        class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-rule bg-card transition-transform duration-base ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:visible"
        [class.-translate-x-full]="!menuOpen()"
        [class.invisible]="!menuOpen()"
      >
        <div class="flex h-14 items-center gap-3 border-b border-rule px-4">
          <a routerLink="/claims" class="flex flex-1 select-none items-center gap-3 text-ink no-underline" (click)="closeMenu()">
            <app-brand-mark [size]="32" />
            <span class="flex flex-col leading-tight">
              <span class="text-base font-semibold">JLD Claims</span>
              <span class="text-xs text-ink-faint">Classifier</span>
            </span>
          </a>
          <div class="lg:hidden">
            <button mat-icon-button type="button" aria-label="Close menu" (click)="closeMenu()">
              <mat-icon aria-hidden="true">close</mat-icon>
            </button>
          </div>
        </div>

        <nav class="flex-1 overflow-y-auto px-2 py-3" aria-label="Main navigation">
          <p class="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">Workspace</p>
          <ul class="m-0 flex list-none flex-col gap-1 p-0">
            <li>
              <a
                routerLink="/claims"
                routerLinkActive="nav-link-active"
                [routerLinkActiveOptions]="{ exact: true }"
                ariaCurrentWhenActive="page"
                class="nav-link"
                (click)="closeMenu()"
              >
                <mat-icon aria-hidden="true">dashboard</mat-icon>
                <span>Claims</span>
              </a>
            </li>
            @if (auth.canCreateClaims()) {
              <li>
                <a
                  routerLink="/claims/new"
                  routerLinkActive="nav-link-active"
                  ariaCurrentWhenActive="page"
                  class="nav-link"
                  (click)="closeMenu()"
                >
                  <mat-icon aria-hidden="true">add_circle_outline</mat-icon>
                  <span>New claim</span>
                </a>
              </li>
            }
          </ul>
        </nav>

        <p class="border-t border-rule px-4 py-3 text-xs text-ink-faint">Suggestions only. Nothing is executed automatically.</p>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-rule bg-card px-3 sm:px-4">
          <div class="lg:hidden">
            <button
              mat-icon-button
              type="button"
              aria-label="Open menu"
              aria-controls="app-sidebar"
              [attr.aria-expanded]="menuOpen()"
              (click)="menuOpen.set(true)"
            >
              <mat-icon aria-hidden="true">menu</mat-icon>
            </button>
          </div>
          <a routerLink="/claims" class="flex select-none items-center gap-2 text-ink no-underline lg:hidden">
            <app-brand-mark [size]="28" />
          </a>
          <span class="flex-1"></span>
          <app-user-menu />
        </header>

        <main class="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  readonly menuOpen = signal(false);

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
