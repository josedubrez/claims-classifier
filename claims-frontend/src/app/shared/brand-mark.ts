import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="0 0 64 64"
      [attr.width]="size()"
      [attr.height]="size()"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="brand-mark-d" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--brand-mark-from)" />
          <stop offset="1" stop-color="var(--brand-mark-to)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="var(--brand-mark-tile)" />
      <text
        x="32"
        y="42"
        text-anchor="middle"
        font-family="Inter, Segoe UI, Arial, sans-serif"
        font-size="26"
        font-weight="800"
        letter-spacing="-1"
      >
        <tspan fill="#ffffff">JL</tspan><tspan fill="url(#brand-mark-d)">D</tspan>
      </text>
    </svg>
  `,
})
export class BrandMarkComponent {
  readonly size = input(32);
}
