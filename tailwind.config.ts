import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#F6F3EC',
        linen: '#FFFDF9',
        stoneLine: '#E3DDD0',
        ink: '#1A2421',
        olive: '#56645F',
        sage: {
          DEFAULT: '#1E4D3B',
          soft: '#E7F0EC',
          dark: '#143629',
        },
        brass: {
          DEFAULT: '#A6783C',
          soft: '#F6EFE1',
        },
        terracotta: {
          DEFAULT: '#9E5035',
          soft: '#F7EAE5',
        },
      },
      fontFamily: {
        serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
