/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FEFBEA',
        plum: { DEFAULT: '#480D69', soft: '#673147' },
        ink: '#2B2A2E',
        // sticker pastels (used for pillars / pills)
        sticker: {
          lavender: '#E7DAF1',
          blush: '#F5DCE2',
          butter: '#F6EAB0',
          sage: '#DCEAD3',
          sky: '#D8E5F2',
          peach: '#F8DFCB',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        hand: ['Caveat', 'cursive'],
      },
      borderRadius: {
        paper: '6px',
      },
      boxShadow: {
        paper: '2px 3px 0 rgba(72, 13, 105, 0.08)',
        lift: '3px 5px 0 rgba(72, 13, 105, 0.12)',
      },
    },
  },
  plugins: [],
}
