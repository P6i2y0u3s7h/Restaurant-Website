/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0E0D0B',
          deep: '#090807',
          soft: '#141310',
          card: '#171613',
          elevated: '#1E1D19',
        },
        gold: {
          DEFAULT: '#E4C590',
          light: '#F0D9AE',
          muted: '#C8A972',
          dim: 'rgba(228, 197, 144, 0.2)',
        },
        cream: {
          DEFAULT: '#F5EFE6',
          muted: '#C7BFB1',
        },
        silver: '#A6A29A',
        border: {
          subtle: 'rgba(228, 197, 144, 0.16)',
          light: 'rgba(255, 255, 255, 0.1)',
        },
      },
      fontFamily: {
        serif: ['Forum', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'Forum', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      letterSpacing: {
        luxury: '0.28em',
        wideplus: '0.18em',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #F0D9AE 0%, #E4C590 48%, #B99352 100%)',
        'dark-radial': 'radial-gradient(ellipse at center, #1B1915 0%, #0E0D0B 72%)',
      },
      animation: {
        'spin-slow': 'spin 22s linear infinite',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        shimmer: 'shimmer 2.2s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
