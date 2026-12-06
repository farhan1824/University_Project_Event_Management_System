/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#101010',
        offwhite: '#FDFCF8',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'premium': '0 4px 20px -2px rgba(16, 16, 16, 0.05), 0 2px 6px -1px rgba(16, 16, 16, 0.03)',
        'premium-hover': '0 12px 32px -4px rgba(16, 16, 16, 0.08), 0 4px 12px -2px rgba(16, 16, 16, 0.04)',
        'spatial': '0 20px 40px -10px rgba(16, 16, 16, 0.07)',
        'bottom-nav': '0 -4px 24px -2px rgba(16, 16, 16, 0.06)',
        'modal': '0 25px 50px -12px rgba(16, 16, 16, 0.25)',
      }
    },
  },
  plugins: [
    require('daisyui')
  ],
  daisyui: {
    themes: [
      {
        obsidianMinimal: {
          "primary": "#101010",
          "primary-content": "#FDFCF8",
          "secondary": "#101010",
          "secondary-content": "#FDFCF8",
          "accent": "#101010",
          "accent-content": "#FDFCF8",
          "neutral": "#101010",
          "neutral-content": "#FDFCF8",
          "base-100": "#FDFCF8",
          "base-200": "#FDFCF8",
          "base-300": "#E3DBCC",
          "base-content": "#101010",
          "info": "#101010",
          "info-content": "#FDFCF8",
          "success": "#101010",
          "success-content": "#FDFCF8",
          "warning": "#101010",
          "warning-content": "#FDFCF8",
          "error": "#101010",
          "error-content": "#FDFCF8",
        },
      }
    ],
    defaultTheme: "obsidianMinimal"
  }
}
