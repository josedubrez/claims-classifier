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
import { DATE_TIME_FORMAT, STATUS_LABELS } from '../../core/labels.es';
import { ClaimTypeLabelPipe, PriorityLabelPipe, TierLabelPipe } from '../../core/labels.pipes';
import { NotificationService } from '../../core/notification.service';
import { ClaimStatus, ClaimsApi, Priority } from '../../claims-api';
import { PageHeaderComponent } from '../../shared/page-header';
import { ClaimStatusComponent, PRIORITY_TONES, PriorityChipComponent } from '../../shared/status-badge';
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
    ClaimTypeLabelPipe,
    PriorityLabelPipe,
    TierLabelPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Reclamos" subtitle="Reclamos de clientes clasificados, los más recientes primero">
      <div actions class="flex items-center gap-2">
        <button mat-stroked-button type="button" (click)="refresh()" [disabled]="loading()">
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Actualizar
        </button>
        @if (auth.canCreateClaims()) {
          <a mat-flat-button routerLink="/claims/new">
            <mat-icon aria-hidden="true">add</mat-icon>
            Nuevo reclamo
          </a>
        }
      </div>
    </app-page-header>

    <section aria-label="Estadísticas de reclamos" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" data-testid="stats">
      <article class="rounded-card border border-rule bg-card p-4 sm:col-span-2 lg:col-span-1">
        <p class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Total de reclamos</p>
        <p class="mt-2 text-3xl font-semibold text-ink" data-testid="stat-total">{{ totalLabel() }}</p>
        <p class="mt-1 text-xs text-ink-faint">Todos los reclamos que puedes ver</p>
      </article>
      @for (stat of priorityStats(); track stat.key) {
        <article class="rounded-card border border-rule bg-card p-4">
          <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-faint">
            <app-priority-chip [priority]="stat.key" />
            <span>Prioridad {{ stat.key }} &middot; {{ stat.key | priorityLabel }}</span>
          </p>
          <p class="mt-2 text-3xl font-semibold text-ink" [attr.data-testid]="'stat-' + stat.key">{{ stat.count }}</p>
          <p class="mt-1 text-xs text-ink-faint">{{ sampleLabel() }}</p>
        </article>
      }
    </section>

    <section aria-label="Reclamos por estado" class="mt-3 rounded-card border border-rule bg-card p-4">
      <p class="text-xs font-semibold uppercase tracking-wider text-ink-faint">Por estado &middot; {{ sampleLabel() }}</p>
      <ul class="m-0 mt-3 flex list-none flex-wrap gap-x-6 gap-y-3 p-0">
        @for (stat of statusStats(); track stat.key) {
          <li class="flex items-center gap-2">
            <app-claim-status [status]="stat.key" />
            <span class="text-lg font-semibold text-ink" [attr.data-testid]="'stat-' + stat.key">{{ stat.count }}</span>
          </li>
        }
      </ul>
    </section>

    <section class="mt-4 overflow-hidden rounded-card border border-rule bg-card" aria-label="Tabla de reclamos">
      @if (listError(); as err) {
        <app-state-message kind="error" [title]="err.title" [description]="err.message">
          <button mat-stroked-button type="button" class="mt-2" (click)="refresh()">Reintentar</button>
        </app-state-message>
      } @else if (loading() && !items().length) {
        <app-state-message kind="loading" title="Cargando reclamos" />
      } @else if (!items().length) {
        <app-state-message
          kind="empty"
          title="Aún no hay reclamos"
          [description]="auth.canCreateClaims() ? 'Crea el primer reclamo para verlo clasificado aquí.' : 'Los reclamos aparecerán aquí cuando se creen.'"
        >
          @if (auth.canCreateClaims()) {
            <a mat-flat-button routerLink="/claims/new" class="mt-3">Nuevo reclamo</a>
          }
        </app-state-message>
      } @else {
        <div class="overflow-x-auto" [attr.aria-busy]="loading()">
          <table mat-table [dataSource]="items()" class="w-full" aria-label="Reclamos">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef>Reclamo</th>
              <td mat-cell *matCellDef="let claim">
                <a [routerLink]="['/claims', claim.id]" class="font-mono text-sm no-underline hover:underline" [attr.aria-label]="'Abrir reclamo ' + claim.id">{{ claim.id.slice(0, 8) }}</a>
              </td>
            </ng-container>
            <ng-container matColumnDef="customer">
              <th mat-header-cell *matHeaderCellDef>Cliente</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block text-ink">{{ claim.customerId }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.customerTier | tierLabel }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="classification">
              <th mat-header-cell *matHeaderCellDef>Clasificación</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block text-ink">{{ claim.moduleCode ?? 'No detectado' }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.claimType ? (claim.claimType | claimTypeLabel) : '-' }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef>Prioridad</th>
              <td mat-cell *matCellDef="let claim"><app-priority-chip [priority]="claim.priority" /></td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Estado</th>
              <td mat-cell *matCellDef="let claim"><app-claim-status [status]="claim.status" /></td>
            </ng-container>
            <ng-container matColumnDef="created">
              <th mat-header-cell *matHeaderCellDef>Creado</th>
              <td mat-cell *matCellDef="let claim">
                <span class="block whitespace-nowrap text-ink">{{ claim.createdAt | date: dateFormat }}</span>
                <span class="block text-xs text-ink-faint">{{ claim.createdBy ?? 'desconocido' }}</span>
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
          aria-label="Seleccionar página de reclamos"
        />
      }
    </section>
  `,
})
export class ClaimsListComponent {
  private readonly api = inject(ClaimsApi);
  private readonly notifications = inject(NotificationService);
  protected readonly auth = inject(AuthService);

  protected readonly dateFormat = DATE_TIME_FORMAT;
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
    return error ? describeError(error, 'viewClaims') : null;
  });

  protected readonly totalLabel = computed(() =>
    this.sample.hasValue() ? String(this.sample.value().total) : this.page.hasValue() ? String(this.total()) : '-',
  );
  protected readonly sampleLabel = computed(() => {
    const count = this.sample.hasValue() ? this.sample.value().items.length : 0;
    return count ? 'Últimos ' + count + ' reclamos' : 'Sin datos';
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
        this.notifications.error(describeError(error, 'viewClaims').message);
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
