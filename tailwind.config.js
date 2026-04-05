/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        },
        surface: {
          DEFAULT: '#0f0f1a',
          card:    '#1a1a2e',
          elevated:'#252540',
          border:  '#2e2e50',
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-subtle': 'bounce-subtle 1s infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        'bounce-subtle': {
          '0%, 100%': { transform: 'translateY(-4px)' },
          '50%':       { transform: 'translateY(0)' },
        },
        glow: {
          from: { boxShadow: '0 0 5px #7c3aed, 0 0 10px #7c3aed' },
          to:   { boxShadow: '0 0 10px #a78bfa, 0 0 20px #a78bfa, 0 0 30px #7c3aed' },
        },
      },
    },
  },
  plugins: [],
}
