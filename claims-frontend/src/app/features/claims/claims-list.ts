import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { describeError } from '../../core/http-error';
import { NotificationService } from '../../core/notification.service';
import { ClaimStatus, ClaimsApi, Priority } from '../../claims-api';
import { PageHeaderComponent } from '../../shared/page-header';
import { ClaimStatusComponent, PRIORITY_TONES, PriorityChipComponent, STATUS_LABELS } from '../../shared/status-badge';
import { StateMessageComponent } from '../../shared/state-message';

export const STATS_SAMPLE_SIZE = 100;
const PRIORITIES: Priority[] = ['P0', 'P1', 'P2', 'P3'];
const STATUSES: ClaimStatus[] = ['RECEIVED', 'PROCESSING', 'CLASSIFIED', 'NEEDS_REVIEW', 'FAILED'];

@Component({
  selector: 'app-claims-list',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatTableModule,
    RouterLink,
    PageHeaderComponent,
    PriorityChipComponent,
    ClaimStatusComponent,
    StateMessageComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Claims" subtitle="Classified customer claims, newest first">
      <div actions class="flex items-center gap-2">
        <button mat-stroked-button type="button" (click)="refresh()" [disabled]="loading()">
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Refresh
        </button>
        @if (auth.canCreateClaims()) {
          <a mat-flat-button routerLink="/claims/new">
            <mat-icon aria-hidden="true">add</mat-icon>
            New claim
          </a>
        }
      </div>
    </app-page-header>

    <section aria-label="Claim statistics" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" data-testid="stats">
      <article class="rounded-card border border-rule bg-card p-4 sm:col-span-2 lg:col-span-1">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Total claims</p>
        <p class="mt-2 text-3xl font-semibold text-ink" data-testid="stat-total">{{ totalLabel() }}</p>
        <p class="mt-1 text-xs text-ink-faint">All claims you can see</p>
      </article>
      @for (stat of priorityStats(); track stat.key) {
        <article class="rounded-card border border-rule bg-card p-4">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            <app-priority-chip [priority]="stat.key" />
            <span>{{ stat.key }} priority</span>
          </p>
          <p class="mt-2 text-3xl font-semibold text-ink" [attr.data-testid]="'stat-' + stat.key">{{ stat.count }}</p>
          <p class="mt-1 text-xs text-ink-faint">{{ sampleLabel() }}</p>
        </article>
      }
    </section>

    <section aria-label="Claims by status" class="mt-3 rounded-card border border-rule bg-card p-4">
      <p class="text-xs font-semibold uppercase tracking-wider text-ink-faint">By status &middot; {{ sampleLabel() }}</p>
      <ul class="m-0 mt-3 flex list-none flex-wrap gap-x-6 gap-y-3 p-0">
        @for (stat of statusStats(); track stat.key) {
          <li class="flex items-center gap-2">
            <app-claim-status [status]="stat.key" />
            <span class="text-lg font-semibold text-ink" [attr.data-testid]="'stat-' + stat.key">{{ stat.count }}</span>
          </li>
        }
      </ul>
    </section>

    <section class="mt-4 overflow-hidden rounded-card border border-rule bg-card" aria-label="Claims table">
      @if (listError(); as err) {
        <app-state-message kind="error" [title]="err.title" [description]="err.message">
          <button mat-stroked-button type="button" class="mt-2" (click)="refresh()">Try again</button>
        </app-state-message>
      } @else if (loading() && !items().length) {
        <app-state-message kind="loading" title="Loading claims" />
      } @else if (!items().length) {
        <app-state-message
          kind="empty"
          title="No claims yet"
          [description]="auth.canCreateClaims() ? 'Create the first claim to see it classified here.' : 'Claims will show up here once they are created.'"
        >
          @if (auth.canCreateClaims()) {
            <a mat-flat-button routerLink="/claims/new" class="mt-3">New claim</a>
          }
        </app-state-message>
      } @else {
        <div class="overflow-x-auto" [attr.aria-busy]="loading()">
          <table mat-table [dataSource]="items()" class="w-full" aria-label="Claims">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef>Claim</th>
              <td mat-cell *matCellDef="let claim">
                <a [routerLink]="['/claims', claim.id]" class="font-mono text-sm no-underline hover:underline" [attr.aria-label]="'Open claim ' + claim.id">{{ claim.id.slice(0, 8) }}</a>
              </td>
            </ng-container>
            <ng-container matColumnDef="customer">
              <th mat-header-cell *matHeaderCellDef>Customer</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block text-ink">{{ claim.customerId }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.customerTier }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="classification">
              <th mat-header-cell *matHeaderCellDef>Classification</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block text-ink">{{ claim.moduleCode ?? 'Not detected' }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.claimType ?? '-' }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef>Priority</th>
              <td mat-cell *matCellDef="let claim"><app-priority-chip [priority]="claim.priority" /></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let claim"><app-claim-status [status]="claim.status" /></td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block whitespace-nowrap text-ink">{{ claim.createdAt | date: 'MMM d, y, HH:mm' }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.createdBy ?? 'unknown' }}</span>
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        </div>
        <mat-paginator
          [length]="total()"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          [pageSizeOptions]="[10, 25, 50]"
          (page)="onPage($event)"
          aria-label="Select page of claims"
        />
      }
    </section>
  `,
})
export class ClaimsListComponent {
  private readonly api = inject(ClaimsApi);
  private readonly notifications = inject(NotificationService);
  protected readonly auth = inject(AuthService);

  protected readonly columns = ['id', 'customer', 'classification', 'priority', 'status', 'created'];
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(10);

  private readonly page = rxResource({
    params: () => ({ page: this.pageIndex(), size: this.pageSize() }),
    stream: ({ params }) => this.api.list(params.page, params.size),
  });
  private readonly sample = rxResource({
    params: () => true,
    stream: () => this.api.list(0, STATS_SAMPLE_SIZE),
  });

  protected readonly items = computed(() => (this.page.hasValue() ? this.page.value().items : []));
  protected readonly total = computed(() => (this.page.hasValue() ? this.page.value().total : 0));
  protected readonly loading = computed(() => this.page.isLoading());
  protected readonly listError = computed(() => {
    const error = this.page.error();
    return error ? describeError(error, 'view claims') : null;
  });

  protected readonly totalLabel = computed(() =>
    this.sample.hasValue() ? String(this.sample.value().total) : this.page.hasValue() ? String(this.total()) : '-',
  );
  protected readonly sampleLabel = computed(() => {
    const count = this.sample.hasValue() ? this.sample.value().items.length : 0;
    return count ? 'Latest ' + count + ' claims' : 'No data';
  });
  protected readonly priorityStats = computed(() =>
    PRIORITIES.map((key) => ({
      key,
      count: this.sample.hasValue() ? this.sample.value().items.filter((c) => c.priority === key).length : 0,
      tone: PRIORITY_TONES[key],
    })),
  );
  protected readonly statusStats = computed(() =>
    STATUSES.map((key) => ({
      key,
      label: STATUS_LABELS[key],
      count: this.sample.hasValue() ? this.sample.value().items.filter((c) => c.status === key).length : 0,
    })),
  );

  constructor() {
    effect(() => {
      const error = this.page.error();
      if (error) {
        this.notifications.error(describeError(error, 'view claims').message);
      }
    });
  }

  protected onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  protected refresh(): void {
    this.page.reload();
    this.sample.reload();
  }
}
