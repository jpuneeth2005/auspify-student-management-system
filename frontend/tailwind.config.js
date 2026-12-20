/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace'],
      },
      colors: {
        hud: {
          bg: '#070b14',
          surface: '#0d1424',
          elevated: '#131d33',
          border: '#1e2d4a',
          accent: '#06b6d4',
        },
      },
      boxShadow: {
        'hud-glow': '0 0 24px -6px rgba(6, 182, 212, 0.25)',
      },
    },
  },
  plugins: [],
};
