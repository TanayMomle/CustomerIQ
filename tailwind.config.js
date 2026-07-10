/** @type {import('tailwindcss').Config} */
export default {
  // Theme is toggled by a `dark` class on <html> (ThemeContext, ADD §10).
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Semantic tokens resolve to CSS variables defined in src/index.css,
      // so light/dark values live in one place.
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        border: 'var(--color-border)',
        text: 'var(--color-text)',
        muted: 'var(--color-muted)',
        primary: 'var(--color-primary)',
        'primary-contrast': 'var(--color-primary-contrast)',
      },
    },
  },
  plugins: [],
};
