import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ClaimStatus, Priority } from '../claims-api';
import { priorityLabel, statusLabel } from '../core/labels.es';

export type StatusBadgeTone = 'success' | 'neutral' | 'warning' | 'danger' | 'brand';

const TONE_CLASSES: Record<StatusBadgeTone, string> = {
  success: 'bg-verified-soft text-verified',
  neutral: 'bg-field text-ink-soft ring-1 ring-inset ring-rule',
  warning: 'bg-pending-soft text-pending',
  danger: 'bg-stamp-soft text-stamp',
  brand: 'bg-brand-soft text-brand-strong',
};

export const PRIORITY_TONES: Record<Priority, StatusBadgeTone> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'brand',
  P3: 'neutral',
};

export const STATUS_TONES: Record<ClaimStatus, StatusBadgeTone> = {
  RECEIVED: 'neutral',
  PROCESSING: 'brand',
  CLASSIFIED: 'success',
  NEEDS_REVIEW: 'warning',
  FAILED: 'danger',
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="inline-block whitespace-nowrap rounded-control px-2 py-0.5 text-xs font-medium"
    [class]="toneClasses()"
    >{{ label() }}</span
  >`,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<StatusBadgeTone>('neutral');

  protected readonly toneClasses = computed(() => TONE_CLASSES[this.tone()]);
}

@Component({
  selector: 'app-priority-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-0.5 font-mono text-xs font-medium"
    [class]="toneClasses()"
    [attr.aria-label]="tooltip()"
    [attr.title]="tooltip()"
    >{{ priority() ?? '&mdash;' }}</span
  >`,
})
export class PriorityChipComponent {
  readonly priority = input<Priority | null>(null);

  protected readonly tooltip = computed(() => {
    const priority = this.priority();
    return priority ? 'Prioridad ' + priorityLabel(priority) : 'Prioridad sin asignar';
  });

  protected readonly toneClasses = computed(() => {
    const priority = this.priority();
    return TONE_CLASSES[priority ? PRIORITY_TONES[priority] : 'neutral'];
  });
}

@Component({
  selector: 'app-claim-status',
  imports: [StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-status-badge [label]="label()" [tone]="tone()" />`,
})
export class ClaimStatusComponent {
  readonly status = input.required<ClaimStatus>();

  protected readonly label = computed(() => statusLabel(this.status()));
  protected readonly tone = computed(() => STATUS_TONES[this.status()]);
}
