/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#1A1A2E',
        accent: '#4F46E5',
        success: '#10B981',
        warning: '#F59E0B',
        danger: '#EF4444',
        surface: '#FFFFFF',
        'text-primary': '#111827',
        'text-secondary': '#6B7280',
        dark: {
          bg: '#0F0F1A',
          surface: '#1A1A2E',
          text: '#E5E7EB',
          border: '#2D2D5E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        md: '12px',
        lg: '16px',
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(0,0,0,0.08)',
        card: '0 4px 12px rgba(0,0,0,0.06)',
        elevated: '0 8px 24px rgba(0,0,0,0.1)',
      },
    },
  },
  plugins: [],
}
