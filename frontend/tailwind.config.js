/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        civic: {
          bg: '#FAF8F5',
          surface: '#FFFFFF',
          muted: '#F3F0EA',
          border: '#E2DDD4',
          'border-strong': '#CEC7BA',
          ink: '#1E2421',
          'ink-secondary': '#4A534E',
          'ink-muted': '#6D7671',
          forest: '#1B4332',
          'forest-hover': '#143326',
          'forest-soft': '#EBF3EE',
          'forest-border': '#B9D3C4',
          amber: '#C2591B',
          'amber-soft': '#FDF2EA',
          'amber-border': '#F0CBB2',
        }
      }
    },
  },
  plugins: [],
}
