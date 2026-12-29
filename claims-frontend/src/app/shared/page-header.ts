import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="flex flex-wrap items-center justify-between gap-3 pb-5">
      <div class="min-w-0">
        <h1 class="text-2xl font-semibold text-ink">{{ title() }}</h1>
        @if (subtitle()) {
          <p class="mt-1 text-sm text-ink-soft">{{ subtitle() }}</p>
        }
      </div>
      <div class="flex items-center gap-2 empty:hidden">
        <ng-content select="[actions]" />
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);
}
