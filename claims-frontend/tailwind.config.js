/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--paper)',
        card: 'var(--card)',
        field: 'var(--field)',
        ink: {
          DEFAULT: 'var(--ink)',
          soft: 'var(--ink-soft)',
          faint: 'var(--ink-faint)',
        },
        rule: {
          DEFAULT: 'var(--rule)',
          strong: 'var(--rule-strong)',
        },
        brand: {
          DEFAULT: 'var(--brand)',
          strong: 'var(--brand-strong)',
          soft: 'var(--brand-soft)',
          on: 'var(--on-brand)',
          ink: 'var(--brand-ink)',
        },
        verified: {
          DEFAULT: 'var(--verified)',
          soft: 'var(--verified-soft)',
        },
        pending: {
          DEFAULT: 'var(--pending)',
          soft: 'var(--pending-soft)',
        },
        stamp: {
          DEFAULT: 'var(--stamp)',
          soft: 'var(--stamp-soft)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
        brand: ['var(--font-brand)'],
      },
      fontSize: {
        xs: ['0.8rem', { lineHeight: '1.05rem', letterSpacing: '0.01em' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.625rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em' }],
        '2xl': ['1.5rem', { lineHeight: '1.875rem', letterSpacing: '-0.015em' }],
        '3xl': ['2rem', { lineHeight: '2.25rem', letterSpacing: '-0.02em' }],
      },
      borderRadius: {
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
        dialog: 'var(--radius-dialog)',
      },
      borderColor: {
        DEFAULT: 'var(--rule)',
      },
      transitionTimingFunction: {
        out: 'var(--ease-out)',
      },
      transitionDuration: {
        press: 'var(--duration-press)',
        base: 'var(--duration-base)',
        enter: 'var(--duration-enter)',
      },
    },
  },
  corePlugins: { preflight: false },
  plugins: [],
};
