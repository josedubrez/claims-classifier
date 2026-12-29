import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../core/auth/auth.service';
import { ThemeService } from '../core/theme.service';
import { StatusBadgeComponent } from './status-badge';

@Component({
  selector: 'app-user-menu',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" mat-button class="max-w-full" [matMenuTriggerFor]="menu" aria-label="User menu">
      <span class="flex select-none items-center gap-3 text-left">
        <span
          class="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong"
          aria-hidden="true"
          >{{ initials() }}</span
        >
        <span class="flex min-w-0 max-w-[12rem] flex-col leading-tight">
          <span class="truncate text-sm font-medium text-ink" data-testid="display-name">{{ displayName() }}</span>
          <span class="truncate text-xs text-ink-faint">{{ username() }}</span>
        </span>
        <app-status-badge class="hidden sm:inline-block" [label]="role()" tone="brand" />
        <mat-icon class="-mr-2" aria-hidden="true">arrow_drop_down</mat-icon>
      </span>
    </button>

    <mat-menu #menu="matMenu">
      <button mat-menu-item type="button" (click)="theme.toggle()">
        <mat-icon aria-hidden="true">{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
        <span>{{ isDark() ? 'Switch to light mode' : 'Switch to dark mode' }}</span>
      </button>
      <button
        mat-menu-item
        type="button"
        style="--mat-menu-item-label-text-color: var(--stamp); --mat-menu-item-icon-color: var(--stamp)"
        (click)="logout()"
      >
        <mat-icon aria-hidden="true">logout</mat-icon>
        <span>Sign out</span>
      </button>
    </mat-menu>
  `,
})
export class UserMenuComponent {
  private readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);

  protected readonly displayName = computed(() => this.auth.user()?.displayName ?? '');
  protected readonly username = computed(() => this.auth.user()?.username ?? '');
  protected readonly role = computed(() => this.auth.user()?.roles[0] ?? '');
  protected readonly isDark = computed(() => this.theme.theme() === 'dark');
  protected readonly initials = computed(() =>
    this.displayName()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  );

  protected logout(): void {
    void this.auth.logout();
  }
}
