/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
    content: [
      "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
      extend: {
        colors: {
          linkedin: {
            50: '#f0fdfa',
            100: '#ccfbf1',
            200: '#99f6e4',
            300: '#5eead4',
            400: '#2dd4bf',
            500: '#0f766e', // primary LinkedIn blue
            600: '#0f766e',
            700: '#115e59',
            800: '#134e4a',
            900: '#123b39'
          }
        }
      },
    },
    plugins: [],
  }