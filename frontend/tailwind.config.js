/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        emeraldBrand: '#0F6B5C',
        emeraldDark: '#0A4E43',
        emeraldSoft: '#E6F3F0',
        goldBrand: '#E8B04B',
        goldSoft: '#FDF5E4',
        coralBrand: '#C8553D',
        coralSoft: '#FCECE8',
        plumBrand: '#6B3A5B',
        plumSoft: '#F4ECF1',
        ivoryBrand: '#FAF6EE',
        ivoryCard: '#FFFDF9',
        inkPrimary: '#1A2421',
        inkSecondary: '#4B5954',
        inkMuted: '#73827C',
        borderWarm: '#E7DFD1',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        editorial: '0 1px 2px rgba(26, 36, 33, 0.04), 0 8px 24px rgba(26, 36, 33, 0.05)',
        elevated: '0 4px 12px rgba(26, 36, 33, 0.06), 0 20px 44px rgba(26, 36, 33, 0.08)',
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 2.8s ease-in-out infinite',
        'float-slow': 'floatSlow 6s ease-in-out infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
}
