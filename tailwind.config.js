/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        head: ['Space Grotesk', 'Inter', 'sans-serif'],
        mono: ['ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          deep: 'rgb(var(--brand-deep) / <alpha-value>)',
          soft: 'rgb(var(--brand-soft) / <alpha-value>)',
          lighter: 'rgb(var(--brand-lighter) / <alpha-value>)',
        },
        teal: {
          DEFAULT: 'rgb(var(--teal) / <alpha-value>)',
          soft: 'rgb(var(--teal-soft) / <alpha-value>)',
        },
        gold: {
          DEFAULT: 'rgb(var(--gold) / <alpha-value>)',
          soft: 'rgb(var(--gold-soft) / <alpha-value>)',
        },
        background: 'rgb(var(--background) / <alpha-value>)',
        foreground: 'rgb(var(--foreground) / <alpha-value>)',
        card: 'rgb(var(--card) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        'muted-foreground': 'rgb(var(--muted-foreground) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        'sm': '0 1px 2px 0 rgb(20 21 26 / 0.04), 0 1px 1px -1px rgb(20 21 26 / 0.04)',
        'md': '0 4px 8px -2px rgb(20 21 26 / 0.06), 0 2px 4px -1px rgb(20 21 26 / 0.04)',
        'lg': '0 12px 24px -8px rgb(20 21 26 / 0.10), 0 4px 8px -2px rgb(20 21 26 / 0.05)',
        'xl': '0 24px 48px -12px rgb(20 21 26 / 0.18), 0 8px 16px -4px rgb(20 21 26 / 0.08)',
        'brand': '0 12px 28px -8px rgb(255 90 54 / 0.35), 0 4px 8px -2px rgb(255 90 54 / 0.18)',
      },
      animation: {
        'pulse-dot': 'sb-pulse 1.6s infinite',
        'float': 'sb-float 4s ease-in-out infinite',
        'float-slow': 'sb-float-slow 6s ease-in-out infinite',
        'shimmer': 'sb-shimmer 2.5s infinite',
        'gradient': 'sb-gradient 8s ease infinite',
        'scale-in': 'sb-scale-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-up': 'sb-slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
      keyframes: {
        'sb-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.85)' },
        },
        'sb-float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'sb-float-slow': {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(-2deg)' },
        },
        'sb-shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'sb-gradient': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'sb-scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'sb-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
