export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      colors: {
        brand: {
          50: '#eef8f4',
          100: '#d6f0e6',
          500: '#16956f',
          600: '#0f7558',
          700: '#0d5f4a'
        },
        ink: '#17202a'
      },
      boxShadow: {
        panel: '0 16px 50px -28px rgba(23, 32, 42, 0.45)'
      }
    }
  },
  plugins: []
};
