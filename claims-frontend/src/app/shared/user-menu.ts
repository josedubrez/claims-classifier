import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../core/auth/auth.service';
import { roleLabel } from '../core/labels.es';
import { ThemeService } from '../core/theme.service';

@Component({
  selector: 'app-user-menu',
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .user-trigger {
      display: flex;
      width: 100%;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem;
      border: 0;
      border-radius: var(--radius-control);
      background: transparent;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    .user-trigger:hover {
      background-color: var(--field);
    }

    .user-trigger:focus-visible {
      outline: 2px solid var(--brand);
      outline-offset: -2px;
    }
  `],
  template: `
    <button
      type="button"
      class="user-trigger"
      [matMenuTriggerFor]="menu"
      aria-label="Menú de usuario"
      data-testid="user-menu-trigger"
    >
      <span
        class="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong"
        aria-hidden="true"
        >{{ initials() }}</span
      >
      <span class="flex min-w-0 flex-1 flex-col text-left leading-tight">
        <span class="truncate text-sm font-semibold text-ink" data-testid="display-name">{{ displayName() }}</span>
        <span class="truncate text-xs font-medium text-brand-strong" data-testid="user-role">{{ role() }}</span>
        <span class="truncate text-xs text-ink-faint" data-testid="username">{{ username() }}</span>
      </span>
      <mat-icon class="flex-none text-ink-faint" aria-hidden="true">unfold_more</mat-icon>
    </button>

    <mat-menu #menu="matMenu" yPosition="above" xPosition="before">
      <button mat-menu-item type="button" (click)="theme.toggle()">
        <mat-icon aria-hidden="true">{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
        <span>{{ isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro' }}</span>
      </button>
      <button
        mat-menu-item
        type="button"
        style="--mat-menu-item-label-text-color: var(--stamp); --mat-menu-item-icon-color: var(--stamp)"
        (click)="logout()"
      >
        <mat-icon aria-hidden="true">logout</mat-icon>
        <span>Cerrar sesión</span>
      </button>
    </mat-menu>
  `,
})
export class UserMenuComponent {
  private readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);

  protected readonly displayName = computed(() => this.auth.user()?.displayName ?? '');
  protected readonly username = computed(() => this.auth.user()?.username ?? '');
  protected readonly role = computed(() => roleLabel(this.auth.user()?.roles[0]));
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
