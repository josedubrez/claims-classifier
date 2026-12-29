import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type StateMessageKind = 'empty' | 'error' | 'loading';

@Component({
  selector: 'app-state-message',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (kind() === 'loading') {
      <div class="flex flex-col gap-3 p-4" aria-live="polite" aria-busy="true">
        <span class="sr-only">{{ title() }}</span>
        <div class="h-4 w-2/3 animate-pulse rounded-control bg-ink-faint opacity-20"></div>
        <div class="h-4 w-full animate-pulse rounded-control bg-ink-faint opacity-20"></div>
        <div class="h-4 w-5/6 animate-pulse rounded-control bg-ink-faint opacity-20"></div>
      </div>
    } @else {
      <div
        class="flex flex-col items-center gap-2 px-6 py-10 text-center"
        [attr.role]="kind() === 'error' ? 'alert' : null"
        [attr.aria-live]="kind() === 'error' ? null : 'polite'"
      >
        <mat-icon [class]="iconClasses()" aria-hidden="true">{{ icon() }}</mat-icon>
        <p class="text-base font-medium text-ink">{{ title() }}</p>
        @if (description()) {
          <p class="max-w-sm text-sm text-ink-soft">{{ description() }}</p>
        }
        <ng-content />
      </div>
    }
  `,
})
export class StateMessageComponent {
  readonly kind = input<StateMessageKind>('empty');
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);

  protected readonly icon = computed(() => (this.kind() === 'error' ? 'error_outline' : 'inbox'));
  protected readonly iconClasses = computed(() =>
    this.kind() === 'error' ? 'text-stamp' : 'text-ink-faint',
  );
}
