/** @type {import('tailwindcss').Config} */
// EMRAN design tokens. Change a colour/font HERE and the whole site follows.
// NOTE: font sizes are no longer overridden — Tailwind's full default scale (text-5xl, text-6xl …) is available again.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Brand navy (the portal's primary colour)
        navy: {
          DEFAULT: '#001F5B',
          dark: '#001845',
          light: '#0A3D6B',
          50: '#F3F6FB',
          100: '#E4EAF5',
          200: '#C5D2EA',
        },
        // Brand red (accent / calls to action)
        brand: {
          DEFAULT: '#E30613',
          dark: '#C20511',
          50: '#FEF1F2',
        },
        surface: '#F6F8FC',
        'slate-gray': '#6D6D6D',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(0, 31, 91, 0.04), 0 8px 24px rgba(0, 31, 91, 0.07)',
        lift: '0 2px 4px rgba(0, 31, 91, 0.05), 0 18px 40px rgba(0, 31, 91, 0.14)',
        '3xl': '0 10px 40px rgba(0, 0, 0, 0.25)',
      },
      screens: {
        wide: '1440px',
      },
    },
  },
  plugins: [],
}
