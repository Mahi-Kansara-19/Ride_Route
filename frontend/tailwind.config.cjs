/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#142B4A', // Midnight Navy
        secondary: '#2864D8', // Royal Blue
        accent: '#FF8A3D', // Vibrant Orange
        background: '#F8FAFC', // Soft White
        card: '#FFFFFF', // Pure White
        textPrimary: '#172033', // Deep Charcoal
        textSecondary: '#718096', // Muted Slate
        border: '#E5EAF1', // Soft Grey
        success: '#16A36A', // Green
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
      },
    },
  },
  plugins: [],
};