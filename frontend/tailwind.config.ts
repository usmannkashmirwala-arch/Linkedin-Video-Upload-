import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'bcb-red':    '#E8251A',
        'bcb-cream':  '#F5F0E8',
        'bcb-dark':   '#0D0D0D',
        'bcb-lime':   '#C8F135',
        'bcb-gray':   '#6B6B6B',
        'bcb-border': '#E0DAD0',
      },
      fontFamily: {
        'anton': ['Anton', 'sans-serif'],
        'dm':    ['DM Sans', 'sans-serif'],
        'mono':  ['DM Mono', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;
