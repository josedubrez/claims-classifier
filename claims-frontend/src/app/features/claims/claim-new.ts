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
    <app-page-header title="New claim" subtitle="Describe the customer claim and it will be classified automatically">
      <a actions mat-stroked-button routerLink="/claims">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>
        Back to claims
      </a>
    </app-page-header>

    <section class="max-w-3xl rounded-card border border-rule bg-card p-5 sm:p-6">
      <form class="flex flex-col gap-1" novalidate (submit)="onSubmit($event)">
        <div class="grid gap-x-4 sm:grid-cols-2">
          <mat-form-field appearance="outline">
            <mat-label>Customer id</mat-label>
            <input matInput id="customerId" autocomplete="off" [formField]="claimForm.customerId" />
            @if (claimForm.customerId().touched() && claimForm.customerId().invalid()) {
              <mat-error>Customer id is required</mat-error>
            }
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Customer tier</mat-label>
            <select matNativeControl id="customerTier" [formField]="claimForm.customerTier">
              <option value="STANDARD">Standard</option>
              <option value="PREMIUM">Premium</option>
              <option value="ENTERPRISE">Enterprise</option>
            </select>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Claim</mat-label>
          <textarea matInput id="text" rows="6" [formField]="claimForm.text"></textarea>
          <mat-hint align="end">{{ model().text.length }} / 4000</mat-hint>
          @if (claimForm.text().touched() && claimForm.text().invalid()) {
            <mat-error>Describe the claim (up to 4000 characters)</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Metadata (optional)</mat-label>
          <textarea matInput id="metadata" rows="3" [formField]="claimForm.metadata"></textarea>
          <mat-hint>One key=value per line, e.g. invoiceId=F-9</mat-hint>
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
          <a mat-stroked-button routerLink="/claims">Cancel</a>
          <button mat-flat-button type="submit" [disabled]="loading()">
            @if (loading()) {
              <span class="flex items-center justify-center gap-2">
                <mat-progress-spinner diameter="18" mode="indeterminate" />
                Classifying...
              </span>
            } @else {
              Submit claim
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

  protected readonly model = signal({
    customerId: '',
    customerTier: 'STANDARD',
    text: '',
    metadata: '',
  });

  protected readonly claimForm = form(this.model, (path) => {
    required(path.customerId, { message: 'Customer id is required' });
    required(path.text, { message: 'Describe the claim' });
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
        this.notifications.success('Claim classified');
        await this.router.navigate(['/claims', claim.id]);
      } catch (e) {
        const friendly = describeError(e, 'create claims');
        this.error.set(friendly);
        this.notifications.error(friendly.message);
      } finally {
        this.loading.set(false);
      }
    });
  }
}
