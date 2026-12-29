import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength, required, submit } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { describeError, FriendlyError } from '../../core/http-error';
import { NotificationService } from '../../core/notification.service';
import { ClaimsApi, CustomerTier, parseMetadata } from '../../claims-api';
import { TIER_LABELS } from '../../core/labels.es';
import { PageHeaderComponent } from '../../shared/page-header';

@Component({
  selector: 'app-claim-new',
  imports: [
    FormField,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    RouterLink,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Nuevo reclamo" subtitle="Describe el reclamo del cliente y se clasificará automáticamente">
      <a actions mat-stroked-button routerLink="/claims">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>
        Volver a reclamos
      </a>
    </app-page-header>

    <section class="max-w-3xl rounded-card border border-rule bg-card p-5 sm:p-6">
      <form class="flex flex-col gap-1" novalidate (submit)="onSubmit($event)">
        <div class="grid gap-x-4 sm:grid-cols-2">
          <mat-form-field appearance="outline">
            <mat-label>ID de cliente</mat-label>
            <input matInput id="customerId" autocomplete="off" [formField]="claimForm.customerId" />
            @if (claimForm.customerId().touched() && claimForm.customerId().invalid()) {
              <mat-error>El ID de cliente es obligatorio</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Nivel del cliente</mat-label>
            <select matNativeControl id="customerTier" [formField]="claimForm.customerTier">
              @for (tier of tiers; track tier.code) {
                <option [value]="tier.code">{{ tier.label }}</option>
              }
            </select>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Reclamo</mat-label>
          <textarea matInput id="text" rows="6" [formField]="claimForm.text"></textarea>
          <mat-hint align="end">{{ model().text.length }} / 4000</mat-hint>
          @if (claimForm.text().touched() && claimForm.text().invalid()) {
            <mat-error>Describe el reclamo (hasta 4000 caracteres)</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Metadatos (opcional)</mat-label>
          <textarea matInput id="metadata" rows="3" [formField]="claimForm.metadata"></textarea>
          <mat-hint>Un par clave=valor por línea, p. ej. invoiceId=F-9</mat-hint>
        </mat-form-field>

        <div aria-live="assertive">
          @if (error(); as err) {
            <div class="mt-2 flex items-start gap-2 rounded-control bg-stamp-soft p-3 text-sm text-stamp" role="alert">
              <mat-icon class="shrink-0" aria-hidden="true">{{ err.forbidden ? 'lock' : 'error_outline' }}</mat-icon>
              <span><strong class="font-semibold">{{ err.title }}.</strong> {{ err.message }}</span>
            </div>
          }
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <a mat-stroked-button routerLink="/claims">Cancelar</a>
          <button mat-flat-button type="submit" [disabled]="loading()">
            @if (loading()) {
              <span class="flex items-center justify-center gap-2">
                <mat-progress-spinner diameter="18" mode="indeterminate" />
                Clasificando...
              </span>
            } @else {
              Enviar reclamo
            }
          </button>
        </div>
      </form>
    </section>
  `,
})
export class ClaimNewComponent {
  private readonly api = inject(ClaimsApi);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  protected readonly tiers = (Object.keys(TIER_LABELS) as CustomerTier[]).map((code) => ({
    code,
    label: TIER_LABELS[code],
  }));

  protected readonly model = signal({
    customerId: '',
    customerTier: 'STANDARD',
    text: '',
    metadata: '',
  });

  protected readonly claimForm = form(this.model, (path) => {
    required(path.customerId, { message: 'El ID de cliente es obligatorio' });
    required(path.text, { message: 'Describe el reclamo' });
    maxLength(path.text, 4000);
  });

  protected readonly loading = signal(false);
  protected readonly error = signal<FriendlyError | null>(null);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.loading()) {
      return;
    }
    await submit(this.claimForm, async () => {
      const value = this.model();
      this.loading.set(true);
      this.error.set(null);
      try {
        const claim = await firstValueFrom(
          this.api.submit({
            customerId: value.customerId.trim(),
            customerTier: value.customerTier as CustomerTier,
            text: value.text,
            metadata: parseMetadata(value.metadata),
          }),
        );
        this.notifications.success('Reclamo clasificado');
        await this.router.navigate(['/claims', claim.id]);
      } catch (e) {
        const friendly = describeError(e, 'createClaims');
        this.error.set(friendly);
        this.notifications.error(friendly.message);
      } finally {
        this.loading.set(false);
      }
    });
  }
}
