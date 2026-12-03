const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        sunken: token('sunken'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        accent: token('accent'),
        'accent-strong': token('accent-strong'),
        'accent-soft': token('accent-soft'),
        ok: token('ok'),
        warn: token('warn'),
        danger: token('danger'),
      },
      fontFamily: { sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '14px', control: '10px' },
      keyframes: {
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'sheet-in': {
          from: { transform: 'translateY(24px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: { 'toast-in': 'toast-in 180ms ease-out', 'sheet-in': 'sheet-in 220ms ease-out' },
      boxShadow: { soft: '0 1px 2px rgb(20 33 43 / 0.06), 0 4px 16px rgb(20 33 43 / 0.04)' },
    },
  },
  plugins: [],
};
