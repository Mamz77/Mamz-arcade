/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          bg:      '#0a0a0f',
          surface: '#12121a',
          card:    '#1a1a2e',
          border:  '#2a2a4a',
          neon:    '#7c3aed',
          pink:    '#ec4899',
          cyan:    '#06b6d4',
          yellow:  '#fbbf24',
          green:   '#10b981',
          red:     '#ef4444',
        },
      },
      fontFamily: {
        display: ['var(--font-orbitron)', 'monospace'],
        body:    ['var(--font-inter)', 'sans-serif'],
      },
      boxShadow: {
        neon:      '0 0 20px rgba(124,58,237,0.5)',
        'neon-sm': '0 0 10px rgba(124,58,237,0.3)',
        pink:      '0 0 20px rgba(236,72,153,0.5)',
        cyan:      '0 0 20px rgba(6,182,212,0.5)',
      },
      animation: {
        'pulse-neon': 'pulse-neon 2s ease-in-out infinite',
        'float':      'float 3s ease-in-out infinite',
        'scanline':   'scanline 8s linear infinite',
      },
      keyframes: {
        'pulse-neon': {
          '0%,100%': { boxShadow: '0 0 20px rgba(124,58,237,0.5)' },
          '50%':      { boxShadow: '0 0 40px rgba(124,58,237,0.9), 0 0 80px rgba(124,58,237,0.3)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%':     { transform: 'translateY(-8px)' },
        },
        scanline: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
    },
  },
  plugins: [],
};
