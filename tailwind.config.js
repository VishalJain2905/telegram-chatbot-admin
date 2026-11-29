/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef8f5',
          100: '#d5efe7',
          200: '#aee0d0',
          300: '#7cc9b3',
          400: '#4eab94',
          500: '#348f7a',
          600: '#277363',
          700: '#225c51',
          800: '#1f4a43',
          900: '#1c3e39',
        },
        ink: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d5dae3',
          300: '#b0b9c9',
          400: '#8593aa',
          500: '#667690',
          600: '#515e76',
          700: '#434d60',
          800: '#3a4251',
          900: '#343946',
          950: '#22262f',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'Segoe UI', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(34, 38, 47, 0.06), 0 8px 24px rgba(34, 38, 47, 0.06)',
      },
    },
  },
  plugins: [],
};
