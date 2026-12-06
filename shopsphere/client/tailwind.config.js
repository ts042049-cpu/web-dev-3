/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        neutral: {
          50: '#FAF8F5',
          100: '#F2EFE8',
          200: '#E5DFD3',
          300: '#D3CBBC',
          400: '#9A9182',
          500: '#70685B',
          600: '#524B40',
          700: '#39342C',
          800: '#24211C',
          900: '#161411',
          950: '#0C0B0A',
        },
        champagne: {
          50: '#FBF7ED',
          100: '#F5EBD4',
          200: '#EBD3A3',
          300: '#DFBC77',
          400: '#C89E4C',
          500: '#A97F34',
          600: '#856022',
          700: '#634617',
        },
        surface: {
          50: '#FAF8F5',
          100: '#F2EFE8',
          200: '#E5DFD3',
        },
      },
      boxShadow: {
        soft: '0 2px 16px rgba(12, 11, 10, 0.05)',
        card: '0 14px 38px rgba(12, 11, 10, 0.09)',
        elevated: '0 24px 64px rgba(12, 11, 10, 0.22)',
        gold: '0 10px 32px rgba(200, 158, 76, 0.22)',
      },
    },
  },
  plugins: [],
};
