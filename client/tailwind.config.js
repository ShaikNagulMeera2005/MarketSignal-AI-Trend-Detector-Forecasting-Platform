/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fef2f2',
          100: '#fee2e2',
          200: '#fecaca',
          300: '#fca5a5',
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
          800: '#991b1b',
          900: '#7f1d1d',
          950: '#450a0a',
        },
        redtheme: {
          primary: '#dc2626',
          hover: '#b91c1c',
          light: '#fef2f2',
          border: '#fecaca',
          glow: 'rgba(220, 38, 38, 0.35)'
        },
        dark: {
          bg: '#0f0507',
          card: '#180a0e',
          cardHover: '#240f15',
          border: '#37151e',
          muted: '#a89096'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      }
    },
  },
  plugins: [],
}
