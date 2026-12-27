import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, maxLength, required } from '@angular/forms/signals';
import { Claim, ClaimsApi, parseMetadata } from './claims-api';

@Component({
  imports: [FormField],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly api = inject(ClaimsApi);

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
  protected readonly result = signal<Claim | null>(null);
  protected readonly error = signal('');

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.claimForm().invalid() || this.loading()) {
      return;
    }
    const value = this.model();
    this.loading.set(true);
    this.error.set('');
    this.result.set(null);
    this.api
      .submit({
        customerId: value.customerId,
        customerTier: value.customerTier as 'STANDARD' | 'PREMIUM' | 'ENTERPRISE',
        text: value.text,
        metadata: parseMetadata(value.metadata),
      })
      .subscribe({
        next: (claim) => {
          this.result.set(claim);
          this.loading.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.error.set(
            e.status === 502
              ? 'The claim was stored but could not be processed (domain service unavailable).'
              : e.status === 0
                ? 'Cannot reach the orchestrator on :8080.'
                : `Unexpected error (${e.status}).`,
          );
          this.loading.set(false);
        },
      });
  }
}
