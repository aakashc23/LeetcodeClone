// Neutral (non-blue) greys: dark surfaces collapse onto the black "ink" scale
const NEUTRAL = {
  50: '#FAFAFA',
  100: '#F5F5F5',
  200: '#E5E5E5',
  300: '#D4D4D4',
  400: '#A3A3A3',
  500: '#737373',
  600: '#404040',
  700: '#262626',
  800: '#141414',
  900: '#0A0A0A',
  950: '#050505',
};

const GOLD = {
  50: '#FFFDE7',
  100: '#FFF8C4',
  200: '#FEF08A',
  300: '#FDE047',
  400: '#FACC15',
  500: '#F5C518',
  600: '#D4A20A',
  700: '#A16207',
  800: '#854D0E',
  900: '#713F12',
  950: '#422006',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gold: GOLD,
        gray: NEUTRAL,
        slate: NEUTRAL,
        zinc: NEUTRAL,
        // Remap the legacy orange brand accent to gold
        orange: GOLD,
        ink: {
          950: '#050505',
          900: '#0A0A0A',
          800: '#121212',
          700: '#1A1A1A',
          600: '#262626',
        },
      },
      boxShadow: {
        'gold-glow': '0 0 0 1px rgba(245,197,24,0.25), 0 8px 30px -8px rgba(245,197,24,0.25)',
        'gold-sm': '0 0 14px -2px rgba(250,204,21,0.35)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #FDE047 0%, #F5C518 45%, #CA8A04 100%)',
      },
      screens: {
        'xs': '475px',
        'mobile-max': {'max': '999px'}, // Custom breakpoint for width < 1000px (mobile)
        'desktop': '1000px', // Custom breakpoint for width >= 1000px (desktop)
        '3xl': '1450px', // Custom breakpoint for width > 1450px
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'bounce-subtle': 'bounceSubtle 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
