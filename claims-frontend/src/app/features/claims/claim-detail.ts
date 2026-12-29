import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { describeError } from '../../core/http-error';
import { ClaimsApi } from '../../claims-api';
import { PageHeaderComponent } from '../../shared/page-header';
import { StateMessageComponent } from '../../shared/state-message';
import { ClaimStatusComponent, PriorityChipComponent, StatusBadgeComponent } from '../../shared/status-badge';

@Component({
  selector: 'app-claim-detail',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    PageHeaderComponent,
    PriorityChipComponent,
    ClaimStatusComponent,
    StateMessageComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Claim details" [subtitle]="claimResource.hasValue() ? claimResource.value().id : null">
      <a actions mat-stroked-button routerLink="/claims">
        <mat-icon aria-hidden="true">arrow_back</mat-icon>
        Back to claims
      </a>
    </app-page-header>

    @if (failure(); as err) {
      <section class="rounded-card border border-rule bg-card">
        <app-state-message kind="error" [title]="err.title" [description]="err.message" />
      </section>
    } @else if (claimResource.hasValue()) {
      @let claim = claimResource.value();
      <div class="grid gap-4 lg:grid-cols-3">
        <section class="rounded-card border border-rule bg-card p-5 lg:col-span-2" aria-labelledby="classification-title">
          <div class="flex flex-wrap items-center gap-3">
            <h2 id="classification-title" class="text-lg font-semibold text-ink">Classification</h2>
            <app-priority-chip [priority]="claim.priority" />
            <app-claim-status [status]="claim.status" />
          </div>
          <dl class="m-0 mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Module</dt>
              <dd class="m-0 mt-1 text-ink">{{ claim.moduleCode ?? 'Not detected' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Type</dt>
              <dd class="m-0 mt-1 text-ink">{{ claim.claimType ?? 'Not detected' }}</dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Customer</dt>
              <dd class="m-0 mt-1 text-ink">{{ claim.customerId }} <span class="text-ink-faint">&middot; {{ claim.customerTier }}</span></dd>
            </div>
            <div>
              <dt class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Created</dt>
              <dd class="m-0 mt-1 text-ink">
                {{ claim.createdAt | date: 'MMM d, y, HH:mm' }}
                <span class="text-ink-faint">by {{ claim.createdBy ?? 'unknown' }}</span>
              </dd>
            </div>
          </dl>
          <h3 class="mt-5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Justification</h3>
          <p class="mt-1 text-ink" data-testid="justification">{{ claim.justification ?? 'No justification available.' }}</p>
          <h3 class="mt-5 text-xs font-semibold uppercase tracking-wider text-ink-faint">Original claim</h3>
          <p class="mt-1 whitespace-pre-wrap rounded-control bg-field p-3 text-sm text-ink-soft">{{ claim.text }}</p>
        </section>

        <section class="rounded-card border border-rule bg-card p-5" aria-labelledby="incidents-title">
          <h2 id="incidents-title" class="text-lg font-semibold text-ink">Active incidents</h2>
          <ul class="m-0 mt-3 flex list-none flex-col gap-2 p-0">
            @for (incident of claim.activeIncidents; track incident.id) {
              <li class="rounded-control bg-field p-3">
                <div class="flex items-center justify-between gap-2">
                  <code class="font-mono text-xs text-ink-faint">{{ incident.id }}</code>
                  <app-status-badge [label]="incident.severity" [tone]="severityTone(incident.severity)" />
                </div>
                <p class="mt-1 text-sm text-ink">{{ incident.title }}</p>
                <p class="text-xs text-ink-faint">{{ incident.moduleCode }}</p>
              </li>
            } @empty {
              <li class="text-sm text-ink-soft">No active incidents for this module.</li>
            }
          </ul>
        </section>
      </div>

      <section class="mt-4" aria-labelledby="actions-title">
        <div class="flex flex-wrap items-baseline gap-x-3">
          <h2 id="actions-title" class="text-lg font-semibold text-ink">Suggested actions</h2>
          <p class="flex items-center gap-1 text-xs text-ink-faint" data-testid="suggestions-note">
            <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">info_outline</mat-icon>
            Suggestions only, nothing is executed automatically.
          </p>
        </div>
        <div class="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          @for (action of claim.availableActions; track action.actionCode) {
            <article class="flex flex-col gap-2 rounded-card border border-rule bg-card p-4" data-testid="action-card">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <code class="font-mono text-sm font-medium text-ink">{{ action.actionCode }}</code>
                @if (action.requiresApproval) {
                  <app-status-badge label="Requires approval" tone="warning" />
                }
              </div>
              <p class="text-sm text-ink-soft">{{ action.description }}</p>
              @if (action.missingParams.length) {
                <p class="flex flex-wrap items-center gap-1 rounded-control bg-stamp-soft p-2 text-xs text-stamp" data-testid="missing-params">
                  <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">error_outline</mat-icon>
                  <span class="font-semibold">Missing:</span>
                  {{ action.missingParams.join(', ') }}
                </p>
              }
            </article>
          } @empty {
            <p class="text-sm text-ink-soft">No actions available.</p>
          }
        </div>
      </section>
    } @else {
      <section class="rounded-card border border-rule bg-card">
        <app-state-message kind="loading" title="Loading claim" />
      </section>
    }
  `,
})
export class ClaimDetailComponent {
  private readonly api = inject(ClaimsApi);

  readonly id = input.required<string>();

  protected readonly claimResource = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });

  protected readonly failure = computed(() => {
    const error = this.claimResource.error();
    return error ? describeError(error, 'view this claim') : null;
  });

  protected severityTone(severity: string): 'danger' | 'warning' | 'neutral' {
    const value = severity.toUpperCase();
    return value === 'CRITICAL' || value === 'HIGH' ? 'danger' : value === 'MEDIUM' ? 'warning' : 'neutral';
  }
}
