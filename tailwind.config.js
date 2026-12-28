/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: {
          background: 'rgb(var(--royal-background) / <alpha-value>)',
          ivory: 'rgb(var(--royal-ivory) / <alpha-value>)',
          champagne: 'rgb(var(--royal-champagne) / <alpha-value>)',
          ink: 'rgb(var(--royal-ink) / <alpha-value>)',
          muted: 'rgb(var(--royal-muted) / <alpha-value>)',
          gold: 'rgb(var(--royal-gold) / <alpha-value>)',
          button: 'rgb(var(--royal-button) / <alpha-value>)',
        },
      },
      fontFamily: {
        'khmer-heading': ['"Moul"', '"Moulpali"', 'serif'],
        'khmer-display': ['"Moulpali"', '"Moul"', 'serif'],
        'khmer-body': ['"Kantumruy Pro"', '"Battambang"', 'sans-serif'],
        'en-heading': ['"Cormorant Garamond"', 'Georgia', 'serif'],
        'en-body': ['"Kantumruy Pro"', 'sans-serif'],
      },
      boxShadow: {
        royal: '0 20px 50px -15px rgb(var(--royal-ink) / 0.12), 0 8px 20px -8px rgb(var(--royal-gold) / 0.22)',
        'gold-glow': '0 0 32px rgb(var(--royal-gold) / 0.25)',
        card: '0 12px 32px -12px rgb(var(--royal-ink) / 0.14)',
      },
    },
  },
  plugins: [],
}
