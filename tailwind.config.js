/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './contact.html',
    './areas-we-serve.html',
    './thank-you.html',
    './services/**/*.html',
    './src/**/*.{ts,js}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F2D40',
          teal: '#157A74',
          orange: '#E57F32',
          sand: '#F6F2E9',
          ink: '#1A2C3A',
        },
      },
      fontFamily: {
        heading: ['Sora', 'sans-serif'],
        body: ['Public Sans', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 25px 50px -30px rgba(15, 45, 64, 0.55)',
      },
      backgroundImage: {
        'hero-glow':
          'radial-gradient(circle at 20% 20%, rgba(229,127,50,0.28), transparent 48%), radial-gradient(circle at 80% 8%, rgba(21,122,116,0.2), transparent 38%), linear-gradient(140deg, #fdfaf5 0%, #f5efe5 55%, #f6f2e9 100%)',
      },
    },
  },
  plugins: [],
}
