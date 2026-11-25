/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        xs: '380px'
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
        playfair: ['Playfair Display', 'serif'],
        vibes: ['Great Vibes', 'cursive'],
        pacifico: ['Pacifico', 'cursive'],
        caveat: ['Caveat', 'cursive'],
        cinzel: ['Cinzel', 'serif'],
        montserrat: ['Montserrat', 'sans-serif'],
        wildflower: ['Satisfy', 'cursive'],
        wanderlust: ['Caveat', 'cursive'],
        sunshine: ['Shrikhand', 'cursive'],
        dream: ['Great Vibes', 'cursive'],
        adventure: ['Special Elite', 'cursive'],
        create: ['Cabin Sketch', 'cursive'],
        bloom: ['Playfair Display', 'serif'],
        serenity: ['Josefin Sans', 'sans-serif'],
        journey: ['Fraunces', 'serif'],
        bohemian: ['Berkshire Swash', 'cursive'],
        soul: ['Comfortaa', 'cursive'],
        magic: ['Dancing Script', 'cursive'],
        imagine: ['Gochi Hand', 'cursive'],
        inspire: ['Bungee', 'cursive'],
        kindness: ['Sacramento', 'cursive']
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' }
        },
        scaleUp: {
          '0%': { transform: 'scale(0.92)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' }
        }
      },
      animation: {
        fadeIn: 'fadeIn 0.35s ease-out forwards',
        scaleUp: 'scaleUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards'
      }
    },
  },
  plugins: [],
}
