import { TestBed } from '@angular/core/testing';
import { BrandMarkComponent } from './brand-mark';

describe('BrandMarkComponent', () => {
  it('renders the CC initials with the second letter on the gradient', async () => {
    const fixture = TestBed.createComponent(BrandMarkComponent);
    fixture.componentRef.setInput('size', 40);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const spans = Array.from(el.querySelectorAll('tspan'));

    expect(el.querySelector('text')?.textContent?.replace(/\s/g, '')).toBe('CC');
    expect(spans.map((s) => s.getAttribute('fill'))).toEqual(['#ffffff', 'url(#brand-mark-d)']);
    expect(el.querySelector('svg')?.getAttribute('width')).toBe('40');
    expect(el.textContent).not.toContain('JLD');
  });
});
