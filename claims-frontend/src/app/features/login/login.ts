import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SEED_USERS, SeedUser } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { describeError } from '../../core/http-error';
import { BRAND_NAME } from '../../core/labels.es';
import { RoleDescriptionPipe, RoleLabelPipe } from '../../core/labels.pipes';
import { BrandMarkComponent } from '../../shared/brand-mark';
import { StatusBadgeComponent } from '../../shared/status-badge';

@Component({
  selector: 'app-login',
  imports: [
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    BrandMarkComponent,
    StatusBadgeComponent,
    RoleDescriptionPipe,
    RoleLabelPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="flex min-h-screen items-center justify-center bg-paper px-4 py-10 sm:px-6">
      <div class="flex w-full max-w-md flex-col gap-4">
        <section
          data-testid="login-card"
          class="rounded-[1.5rem] border border-rule-strong bg-card px-6 py-9 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] sm:px-10"
        >
          <div class="flex select-none flex-col items-center gap-3">
            <app-brand-mark [size]="56" />
            <p class="text-lg font-semibold tracking-tight text-ink">{{ brandName }}</p>
          </div>

          <h1 class="mt-6 text-center text-xl font-semibold text-ink">Inicia sesión en tu cuenta</h1>

          @if (sessionExpired()) {
            <div
              class="mt-5 flex items-center gap-2 rounded-control bg-pending-soft p-3 text-sm text-pending"
              role="status"
            >
              <mat-icon class="shrink-0" aria-hidden="true">warning</mat-icon>
              <span>Tu sesión expiró. Inicia sesión de nuevo.</span>
            </div>
          }

          <form class="mt-5 flex flex-col gap-1" novalidate (submit)="onSubmit($event)">
            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Usuario</mat-label>
              <input matInput id="username" autocomplete="username" autocapitalize="none" [formField]="loginForm.username" />
              @if (loginForm.username().touched() && loginForm.username().invalid()) {
                <mat-error>El usuario es obligatorio</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline" class="w-full">
              <mat-label>Contraseña</mat-label>
              <input
                matInput
                id="password"
                autocomplete="current-password"
                [type]="showPassword() ? 'text' : 'password'"
                [formField]="loginForm.password"
              />
              <button
                matSuffix
                mat-icon-button
                type="button"
                class="mr-1"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                [attr.aria-pressed]="showPassword()"
                (click)="showPassword.set(!showPassword())"
              >
                <mat-icon aria-hidden="true">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
              @if (loginForm.password().touched() && loginForm.password().invalid()) {
                <mat-error>La contraseña es obligatoria</mat-error>
              }
            </mat-form-field>

            <div aria-live="assertive">
              @if (errorMessage()) {
                <div class="flex items-center gap-2 rounded-control bg-stamp-soft p-3 text-sm text-stamp" role="alert">
                  <mat-icon class="shrink-0" aria-hidden="true">error_outline</mat-icon>
                  <span>{{ errorMessage() }}</span>
                </div>
              }
            </div>

            <button
              mat-flat-button
              type="submit"
              class="mt-3 w-full [--mat-button-filled-container-height:48px] [--mat-button-filled-label-text-size:15px]"
              [disabled]="loading()"
            >
              @if (loading()) {
                <span class="flex items-center justify-center gap-2">
                  <mat-progress-spinner diameter="18" mode="indeterminate" />
                  Iniciando sesión...
                </span>
              } @else {
                Iniciar sesión
              }
            </button>
          </form>
        </section>

        <aside
          data-testid="seed-users"
          class="rounded-card border border-rule bg-card px-5 py-4"
          aria-labelledby="seed-users-title"
        >
          <h2 id="seed-users-title" class="flex items-center gap-2 text-sm font-semibold text-ink">
            <mat-icon class="text-brand-ink" aria-hidden="true">info_outline</mat-icon>
            Usuarios de prueba (precargados)
          </h2>
          <ul class="m-0 mt-3 flex list-none flex-col gap-2 p-0">
            @for (user of seedUsers; track user.username) {
              <li class="flex items-center gap-3 rounded-control bg-field px-3 py-2">
                <div class="flex min-w-0 flex-1 flex-col">
                  <span class="flex items-center gap-2 text-sm">
                    <code class="font-mono text-ink">{{ user.username }}</code>
                    <app-status-badge [label]="user.role | roleLabel" tone="brand" />
                  </span>
                  <span class="text-xs text-ink-faint">
                    <code class="font-mono">{{ user.password }}</code> &middot; {{ user.role | roleDescription }}
                  </span>
                </div>
                <button
                  mat-stroked-button
                  type="button"
                  [attr.aria-label]="'Rellenar credenciales de ' + user.username"
                  (click)="fill(user)"
                >
                  Usar
                </button>
              </li>
            }
          </ul>
        </aside>
      </div>
    </main>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly brandName = BRAND_NAME;
  protected readonly seedUsers = SEED_USERS;
  protected readonly model = signal({ username: '', password: '' });
  protected readonly loginForm = form(this.model, (path) => {
    required(path.username);
    required(path.password);
  });

  protected readonly showPassword = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly sessionExpired = signal(this.route.snapshot.queryParamMap.has('sessionExpired'));

  protected fill(user: SeedUser): void {
    this.model.set({ username: user.username, password: user.password });
    this.errorMessage.set(null);
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) {
      return;
    }
    await submit(this.loginForm, async () => {
      this.errorMessage.set(null);
      this.sessionExpired.set(false);
      this.loading.set(true);
      try {
        const { username, password } = this.model();
        await firstValueFrom(this.auth.login({ username: username.trim(), password }));
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        await this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/claims');
      } catch (error) {
        this.errorMessage.set(describeError(error, 'signIn').message);
      } finally {
        this.loading.set(false);
      }
    });
  }
}
