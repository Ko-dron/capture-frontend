/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFF5EE',      // page ground
        peach: '#FFE5D4',      // brand soft peach: surfaces, chips
        line: '#F5D9C8',       // hairlines
        edge: '#EBC4AE',       // control borders
        coral: { DEFAULT: '#FF6B4A', soft: '#FFE0D6', ink: '#A8361C' },
        teal: { DEFAULT: '#2B7E7A', dark: '#1F5F5C', soft: '#DCEFEC' },
        ink: { DEFAULT: '#14302E', 2: '#3B4F4D', 3: '#5A6B69' },
        night: { DEFAULT: '#0E1F1E', 2: '#1D3533', text: '#FFF5EE', muted: '#C5D6D3' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { xl: '14px', '2xl': '16px' },
      boxShadow: {
        lift: '0 10px 24px rgba(20,48,46,0.12)',
        pop: '0 18px 40px rgba(20,48,46,0.18)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0,0,.2,1)',
        press: 'cubic-bezier(.2,0,0,1)',
      },
    },
  },
  plugins: [],
};
