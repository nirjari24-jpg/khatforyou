export const OCCASIONS = [
  { id: 'birthday', label: 'Birthday', icon: 'Cake', defaultMusic: 'birthday', defaultFX: 'confetti' },
  { id: 'love', label: 'Love & Sweetheart', icon: 'Heart', defaultMusic: 'romantic', defaultFX: 'hearts' },
  { id: 'friendship', label: 'Best Friends', icon: 'Sun', defaultMusic: 'celebration', defaultFX: 'confetti' },
  { id: 'justbecause', label: 'Just Because', icon: 'Sparkles', defaultMusic: 'serenade', defaultFX: 'sparkles' },
  { id: 'thankyou', label: 'Thank You', icon: 'Smile', defaultMusic: 'serenade', defaultFX: 'sparkles' },
  { id: 'dreams', label: 'Sweet Dreams', icon: 'HeartHandshake', defaultMusic: 'serenade', defaultFX: 'sparkles' },
  { id: 'custom', label: 'Sweet Note', icon: 'Wand2', defaultMusic: 'celebration', defaultFX: 'hearts' }
];

export const THEME_PRESETS = [
  {
    id: 'cherry-vanilla-classic',
    name: 'Cherry Cola & Vanilla',
    bgGradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
    innerGradient: 'linear-gradient(135deg, #fffdf9 0%, #faf4ec 100%)',
    borderStyle: '2px solid rgba(154, 0, 2, 0.25)',
    accentColor: '#9a0002',
    textColor: '#3b0914',
    subtextColor: '#7e2a3c',
    glowColor: 'rgba(154, 0, 2, 0.12)',
    cardFrame: 'cherry-ribbon',
    font: 'Fraunces',
    cardPattern: 'gingham-pink'
  },
  {
    id: 'cherry-gingham-romance',
    name: 'Gingham Berry',
    bgGradient: 'linear-gradient(135deg, #fdf2f4 0%, #fae1e5 100%)',
    innerGradient: 'linear-gradient(135deg, #fffdf9 0%, #fdf2f4 100%)',
    borderStyle: '2px solid #f8c8ce',
    accentColor: '#c81e3b',
    textColor: '#4a0717',
    subtextColor: '#883144',
    glowColor: 'rgba(200, 30, 59, 0.15)',
    cardFrame: 'scallop-pink',
    font: 'Playfair Display',
    cardPattern: 'gingham-red'
  },
  {
    id: 'deep-cherry-cola',
    name: 'Rich Cherry Noir',
    bgGradient: 'linear-gradient(135deg, #6e0d25 0%, #4a0717 100%)',
    innerGradient: 'linear-gradient(135deg, #58081c 0%, #3d0513 100%)',
    borderStyle: '1px solid rgba(255, 204, 213, 0.3)',
    accentColor: '#ffccd5',
    textColor: '#fff0f2',
    subtextColor: '#f8c8ce',
    glowColor: 'rgba(110, 13, 37, 0.35)',
    cardFrame: 'gold-rim',
    font: 'Playfair Display',
    cardPattern: 'none'
  },
  {
    id: 'sweet-strawberry-cream',
    name: 'Strawberry Milk',
    bgGradient: 'linear-gradient(135deg, #fff5f6 0%, #fedee3 100%)',
    innerGradient: 'linear-gradient(135deg, #fffdfa 0%, #fff0f3 100%)',
    borderStyle: '2px solid #fbcfe8',
    accentColor: '#e11d48',
    textColor: '#4c0519',
    subtextColor: '#9f1239',
    glowColor: 'rgba(225, 29, 72, 0.12)',
    cardFrame: 'soft-ribbon',
    font: 'Caveat',
    cardPattern: 'gingham-pink'
  },
  {
    id: 'vanilla-oat-warmth',
    name: 'Warm Vanilla Oat',
    bgGradient: 'linear-gradient(135deg, #faf4ec 0%, #efe6de 100%)',
    innerGradient: 'linear-gradient(135deg, #fffdf9 0%, #f7efe5 100%)',
    borderStyle: '2px solid #ebdcd0',
    accentColor: '#78350f',
    textColor: '#2d1810',
    subtextColor: '#6b4c3e',
    glowColor: 'rgba(120, 53, 15, 0.1)',
    cardFrame: 'vintage-paper',
    font: 'Playfair Display',
    cardPattern: 'gingham-vanilla'
  }
];

export const FONTS = [
  { id: 'wildflower', name: 'Wildflower', style: 'Brush Script', family: "'Satisfy', cursive", class: 'font-wildflower' },
  { id: 'wanderlust', name: 'Wanderlust', style: 'Cute Handwritten', family: "'Caveat', cursive", class: 'font-wanderlust' },
  { id: 'sunshine', name: 'Sunshine', style: 'Retro Groovy', family: "'Shrikhand', cursive", class: 'font-sunshine' },
  { id: 'dream', name: 'Dream', style: 'Flourish Calligraphy', family: "'Great Vibes', cursive", class: 'font-dream' },
  { id: 'adventure', name: 'Adventure', style: 'Vintage Typewriter', family: "'Special Elite', cursive", class: 'font-adventure' },
  { id: 'create', name: 'Create', style: 'Decorative Sketch', family: "'Cabin Sketch', cursive", class: 'font-create' },
  { id: 'bloom', name: 'Bloom', style: 'Botanical Serif', family: "'Playfair Display', serif", class: 'font-bloom' },
  { id: 'serenity', name: 'Serenity', style: 'Minimal Light Sans', family: "'Josefin Sans', sans-serif", class: 'font-serenity' },
  { id: 'journey', name: 'Journey', style: 'Warm Editorial Serif', family: "'Fraunces', serif", class: 'font-journey' },
  { id: 'bohemian', name: 'Bohemian', style: 'Rustic Slab', family: "'Berkshire Swash', cursive", class: 'font-bohemian' },
  { id: 'soul', name: 'Soul', style: 'Boho Rounded', family: "'Comfortaa', cursive", class: 'font-soul' },
  { id: 'magic', name: 'Magic', style: 'Sparkle Script', family: "'Dancing Script', cursive", class: 'font-magic' },
  { id: 'imagine', name: 'Imagine', style: 'Whimsical Lettering', family: "'Gochi Hand', cursive", class: 'font-imagine' },
  { id: 'inspire', name: 'Inspire', style: 'Retro Block', family: "'Bungee', cursive", class: 'font-inspire' },
  { id: 'kindness', name: 'Kindness', style: 'Soft Script', family: "'Sacramento', cursive", class: 'font-kindness' }
];

export const CUTE_FONTS = FONTS;

export const resolveFontFamily = (val) => {
  if (!val) return "'Fraunces', serif";
  // If it's already a full CSS font-family declaration
  if (val.includes(',') || val.includes("'")) return val;
  // Match by id, family, or class
  const found = FONTS.find(
    (f) =>
      f.id.toLowerCase() === val.toLowerCase() ||
      f.family.toLowerCase().includes(val.toLowerCase()) ||
      f.class === val ||
      f.name.toLowerCase().includes(val.toLowerCase())
  );
  if (found) return found.family;
  // Backwards compatibility fallbacks
  if (val === 'Fraunces' || val === 'font-display') return "'Fraunces', serif";
  if (val === 'Playfair Display' || val === 'font-serif') return "'Playfair Display', serif";
  if (val === 'Caveat' || val === 'font-handwritten') return "'Caveat', cursive";
  if (val === 'Great Vibes' || val === 'font-script') return "'Great Vibes', cursive";
  if (val === 'Plus Jakarta Sans' || val === 'font-body') return "'Plus Jakarta Sans', sans-serif";
  if (val === 'Outfit' || val === 'font-outfit') return "'Outfit', sans-serif";
  if (val === 'Pacifico' || val === 'font-pacifico') return "'Pacifico', cursive";
  return val;
};

export const STICKER_COLLECTION = [
  // Romance & Hearts
  { id: 'stk-cherries', emoji: '🍒', label: 'Sweet Cherries', category: 'romance' },
  { id: 'stk-sparkle-heart', emoji: '💖', label: 'Sparkling Heart', category: 'romance' },
  { id: 'stk-heart-ribbon', emoji: '💝', label: 'Heart Ribbon', category: 'romance' },
  { id: 'stk-two-hearts', emoji: '💕', label: 'Two Hearts', category: 'romance' },
  { id: 'stk-beating-heart', emoji: '💓', label: 'Beating Heart', category: 'romance' },
  { id: 'stk-growing-heart', emoji: '💗', label: 'Growing Heart', category: 'romance' },
  { id: 'stk-arrow-heart', emoji: '💘', label: 'Cupid Arrow', category: 'romance' },
  { id: 'stk-fire-heart', emoji: '❤️‍🔥', label: 'Heart on Fire', category: 'romance' },
  { id: 'stk-white-heart', emoji: '🤍', label: 'Pure White Heart', category: 'romance' },
  { id: 'stk-rose', emoji: '🌹', label: 'Red Rose', category: 'romance' },
  { id: 'stk-tulip', emoji: '🌷', label: 'Pink Tulip', category: 'romance' },
  { id: 'stk-bouquet', emoji: '💐', label: 'Flower Bouquet', category: 'romance' },
  { id: 'stk-blossom', emoji: '🌸', label: 'Cherry Blossom', category: 'romance' },
  { id: 'stk-hibiscus', emoji: '🌺', label: 'Pink Hibiscus', category: 'romance' },
  { id: 'stk-kiss', emoji: '💋', label: 'Red Kiss Mark', category: 'romance' },
  { id: 'stk-ring', emoji: '💍', label: 'Diamond Ring', category: 'romance' },
  { id: 'stk-dove', emoji: '🕊️', label: 'Love Dove', category: 'romance' },
  { id: 'stk-hands-heart', emoji: '🫶', label: 'Heart Hands', category: 'romance' },
  { id: 'stk-hug', emoji: '🫂', label: 'Warm Hug', category: 'romance' },
  { id: 'stk-couple-kiss', emoji: '💏', label: 'Couple Kiss', category: 'romance' },
  { id: 'stk-mirror', emoji: '🪞', label: 'Vintage Mirror', category: 'romance' },
  { id: 'stk-ribbon-red', emoji: '🎀', label: 'Red Velvet Bow', category: 'romance' },

  // Sweets & Bakery
  { id: 'stk-strawberry', emoji: '🍓', label: 'Fresh Strawberry', category: 'sweets' },
  { id: 'stk-cake', emoji: '🎂', label: 'Birthday Cake', category: 'sweets' },
  { id: 'stk-cupcake', emoji: '🧁', label: 'Sweet Cupcake', category: 'sweets' },
  { id: 'stk-shortcake', emoji: '🍰', label: 'Strawberry Shortcake', category: 'sweets' },
  { id: 'stk-pie', emoji: '🥧', label: 'Cherry Pie', category: 'sweets' },
  { id: 'stk-chocolate', emoji: '🍫', label: 'Chocolate Bar', category: 'sweets' },
  { id: 'stk-candy', emoji: '🍬', label: 'Sweet Candy', category: 'sweets' },
  { id: 'stk-lollipop', emoji: '🍭', label: 'Swirl Lollipop', category: 'sweets' },
  { id: 'stk-custard', emoji: '🍮', label: 'Caramel Pudding', category: 'sweets' },
  { id: 'stk-donut', emoji: '🍩', label: 'Pink Glazed Donut', category: 'sweets' },
  { id: 'stk-cookie', emoji: '🍪', label: 'Choc Chip Cookie', category: 'sweets' },
  { id: 'stk-croissant', emoji: '🥐', label: 'Butter Croissant', category: 'sweets' },
  { id: 'stk-baguette', emoji: '🥖', label: 'French Baguette', category: 'sweets' },
  { id: 'stk-waffle', emoji: '🧇', label: 'Honey Waffle', category: 'sweets' },
  { id: 'stk-pancake', emoji: '🥞', label: 'Fluffy Pancakes', category: 'sweets' },
  { id: 'stk-icecream', emoji: '🍦', label: 'Soft Serve Ice Cream', category: 'sweets' },
  { id: 'stk-shaved-ice', emoji: '🍧', label: 'Strawberry Shaved Ice', category: 'sweets' },
  { id: 'stk-sundae', emoji: '🍨', label: 'Ice Cream Sundae', category: 'sweets' },
  { id: 'stk-honey', emoji: '🍯', label: 'Honey Pot', category: 'sweets' },
  { id: 'stk-dango', emoji: '🍡', label: 'Sweet Dango', category: 'sweets' },
  { id: 'stk-grapes', emoji: '🍇', label: 'Purple Grapes', category: 'sweets' },
  { id: 'stk-apple', emoji: '🍎', label: 'Red Apple', category: 'sweets' },
  { id: 'stk-peach', emoji: '🍑', label: 'Sweet Peach', category: 'sweets' },
  { id: 'stk-watermelon', emoji: '🍉', label: 'Watermelon Slice', category: 'sweets' },

  // Drinks & Cafe
  { id: 'stk-coffee', emoji: '☕', label: 'Hot Coffee', category: 'cafe' },
  { id: 'stk-boba', emoji: '🧋', label: 'Boba Bubble Tea', category: 'cafe' },
  { id: 'stk-matcha', emoji: '🍵', label: 'Green Tea Matcha', category: 'cafe' },
  { id: 'stk-teapot', emoji: '🫖', label: 'Vintage Teapot', category: 'cafe' },
  { id: 'stk-milk', emoji: '🥛', label: 'Glass of Milk', category: 'cafe' },
  { id: 'stk-juicebox', emoji: '🧃', label: 'Fruit Juice Box', category: 'cafe' },
  { id: 'stk-soda', emoji: '🥤', label: 'Soda with Straw', category: 'cafe' },
  { id: 'stk-clink', emoji: '🥂', label: 'Champagne Cheers', category: 'cafe' },
  { id: 'stk-wine', emoji: '🍷', label: 'Red Wine Glass', category: 'cafe' },
  { id: 'stk-champagne', emoji: '🍾', label: 'Popping Champagne', category: 'cafe' },
  { id: 'stk-cocktail', emoji: '🍹', label: 'Tropical Cocktail', category: 'cafe' },
  { id: 'stk-martini', emoji: '🍸', label: 'Martini Glass', category: 'cafe' },
  { id: 'stk-pretzel', emoji: '🥨', label: 'Warm Pretzel', category: 'cafe' },
  { id: 'stk-sandwich', emoji: '🥪', label: 'Club Sandwich', category: 'cafe' },

  // Birthday & Celebrations
  { id: 'stk-party-popper', emoji: '🎉', label: 'Party Popper', category: 'birthday' },
  { id: 'stk-confetti-ball', emoji: '🎊', label: 'Confetti Ball', category: 'birthday' },
  { id: 'stk-balloon', emoji: '🎈', label: 'Red Balloon', category: 'birthday' },
  { id: 'stk-gift', emoji: '🎁', label: 'Wrapped Gift', category: 'birthday' },
  { id: 'stk-party-face', emoji: '🥳', label: 'Partying Face', category: 'birthday' },
  { id: 'stk-fireworks', emoji: '🎆', label: 'Night Fireworks', category: 'birthday' },
  { id: 'stk-sparkler', emoji: '🎇', label: 'Sparkler Firework', category: 'birthday' },
  { id: 'stk-stars', emoji: '✨', label: 'Magic Stars', category: 'birthday' },
  { id: 'stk-star-yellow', emoji: '⭐', label: 'Golden Star', category: 'birthday' },
  { id: 'stk-glowing-star', emoji: '🌟', label: 'Glowing Star', category: 'birthday' },
  { id: 'stk-dizzy-star', emoji: '💫', label: 'Shooting Spark', category: 'birthday' },
  { id: 'stk-crown', emoji: '👑', label: 'Golden Crown', category: 'birthday' },
  { id: 'stk-wand', emoji: '🪄', label: 'Magic Wand', category: 'birthday' },
  { id: 'stk-pinata', emoji: '🪅', label: 'Colorful Piñata', category: 'birthday' },
  { id: 'stk-disco', emoji: '🪩', label: 'Mirror Disco Ball', category: 'birthday' },
  { id: 'stk-trophy', emoji: '🏆', label: 'Golden Trophy', category: 'birthday' },
  { id: 'stk-medal', emoji: '🎖️', label: 'Honor Medal', category: 'birthday' },

  // Cute Animals & Mascot
  { id: 'stk-bear', emoji: '🧸', label: 'Teddy Bear', category: 'animals' },
  { id: 'stk-bunny', emoji: '🐰', label: 'Fluffy Bunny', category: 'animals' },
  { id: 'stk-cat', emoji: '🐱', label: 'Sweet Kitten', category: 'animals' },
  { id: 'stk-dog', emoji: '🐶', label: 'Cute Puppy', category: 'animals' },
  { id: 'stk-fox', emoji: '🦊', label: 'Playful Fox', category: 'animals' },
  { id: 'stk-panda', emoji: '🐼', label: 'Chubby Panda', category: 'animals' },
  { id: 'stk-koala', emoji: '🐨', label: 'Sweet Koala', category: 'animals' },
  { id: 'stk-chick', emoji: '🐥', label: 'Baby Chick', category: 'animals' },
  { id: 'stk-penguin', emoji: '🐧', label: 'Little Penguin', category: 'animals' },
  { id: 'stk-butterfly', emoji: '🦋', label: 'Blue Butterfly', category: 'animals' },
  { id: 'stk-bee', emoji: '🐝', label: 'Honey Bee', category: 'animals' },
  { id: 'stk-unicorn', emoji: '🦄', label: 'Magical Unicorn', category: 'animals' },
  { id: 'stk-seal', emoji: '🦭', label: 'Baby Seal', category: 'animals' },
  { id: 'stk-dolphin', emoji: '🐬', label: 'Jumping Dolphin', category: 'animals' },
  { id: 'stk-otter', emoji: '🦦', label: 'Friendly Otter', category: 'animals' },
  { id: 'stk-squirrel', emoji: '🐿️', label: 'Little Chipmunk', category: 'animals' },
  { id: 'stk-hedgehog', emoji: '🦔', label: 'Cute Hedgehog', category: 'animals' },
  { id: 'stk-duck', emoji: '🦆', label: 'Yellow Duck', category: 'animals' },
  { id: 'stk-owl', emoji: '🦉', label: 'Wise Owl', category: 'animals' },

  // Moods & Faces
  { id: 'stk-smiling-hearts', emoji: '🥰', label: 'In Love Face', category: 'moods' },
  { id: 'stk-heart-eyes', emoji: '😍', label: 'Heart Eyes', category: 'moods' },
  { id: 'stk-pleading', emoji: '🥺', label: 'Puppy Eyes', category: 'moods' },
  { id: 'stk-holding-tears', emoji: '🥹', label: 'Touched Joy', category: 'moods' },
  { id: 'stk-blowing-kiss', emoji: '😘', label: 'Blowing Kiss', category: 'moods' },
  { id: 'stk-kiss-eyes-closed', emoji: '😚', label: 'Sweet Kiss', category: 'moods' },
  { id: 'stk-yummy', emoji: '😋', label: 'Yummy Smile', category: 'moods' },
  { id: 'stk-cat-hearts', emoji: '😻', label: 'Heart Eyes Kitty', category: 'moods' },
  { id: 'stk-star-struck', emoji: '🤩', label: 'Star Struck', category: 'moods' },
  { id: 'stk-blushing-hand', emoji: '🤭', label: 'Giggle Shy', category: 'moods' },
  { id: 'stk-hugging-face', emoji: '🤗', label: 'Open Hugs', category: 'moods' },
  { id: 'stk-angel', emoji: '😇', label: 'Halo Angel', category: 'moods' },
  { id: 'stk-relieved', emoji: '😌', label: 'Calm & Peaceful', category: 'moods' },
  { id: 'stk-see-no-evil', emoji: '🙈', label: 'Shy Monkey', category: 'moods' },
  { id: 'stk-hear-no-evil', emoji: '🙉', label: 'Secret Monkey', category: 'moods' },
  { id: 'stk-fire', emoji: '🔥', label: 'Lit & Awesome', category: 'moods' },
  { id: 'stk-brown-heart', emoji: '🤎', label: 'Mocha Heart', category: 'moods' },

  // Letters & Vintage Memories
  { id: 'stk-letter', emoji: '💌', label: 'Love Letter', category: 'letters' },
  { id: 'stk-scroll', emoji: '📜', label: 'Vintage Scroll', category: 'letters' },
  { id: 'stk-envelope-stamp', emoji: '📮', label: 'Japanese Postbox', category: 'letters' },
  { id: 'stk-envelope-open', emoji: '✉️', label: 'Open Letter', category: 'letters' },
  { id: 'stk-fountain-pen', emoji: '🖋️', label: 'Fountain Pen', category: 'letters' },
  { id: 'stk-memo-pencil', emoji: '📝', label: 'Notepad & Pencil', category: 'letters' },
  { id: 'stk-open-book', emoji: '📖', label: 'Storybook', category: 'letters' },
  { id: 'stk-camera', emoji: '📷', label: 'Vintage Camera', category: 'letters' },
  { id: 'stk-camera-flash', emoji: '📸', label: 'Camera Flash', category: 'letters' },
  { id: 'stk-film-strip', emoji: '🎞️', label: 'Movie Film', category: 'letters' },
  { id: 'stk-retro-radio', emoji: '📻', label: 'Vintage Radio', category: 'letters' },
  { id: 'stk-music-notes', emoji: '🎶', label: 'Musical Melody', category: 'letters' },
  { id: 'stk-single-note', emoji: '🎵', label: 'Musical Note', category: 'letters' },
  { id: 'stk-guitar', emoji: '🎸', label: 'Acoustic Guitar', category: 'letters' },
  { id: 'stk-piano', emoji: '🎹', label: 'Piano Keys', category: 'letters' },
  { id: 'stk-violin', emoji: '🎻', label: 'Violin Melody', category: 'letters' },
  { id: 'stk-headphones', emoji: '🎧', label: 'Cozy Headphones', category: 'letters' },
  { id: 'stk-vintage-clock', emoji: '🕰️', label: 'Mantel Clock', category: 'letters' },
  { id: 'stk-candle', emoji: '🕯️', label: 'Flickering Candle', category: 'letters' },
  { id: 'stk-key', emoji: '🗝️', label: 'Antique Brass Key', category: 'letters' },
  { id: 'stk-luggage', emoji: '🧳', label: 'Travel Suitcase', category: 'letters' },

  // Nature & Aesthetic Vibes
  { id: 'stk-sunflower', emoji: '🌻', label: 'Bright Sunflower', category: 'nature' },
  { id: 'stk-daisy', emoji: '🌼', label: 'Little Daisy', category: 'nature' },
  { id: 'stk-leaf-herb', emoji: '🌿', label: 'Green Leaves', category: 'nature' },
  { id: 'stk-clover', emoji: '🍀', label: 'Lucky Clover', category: 'nature' },
  { id: 'stk-maple', emoji: '🍁', label: 'Red Maple Leaf', category: 'nature' },
  { id: 'stk-fallen-leaf', emoji: '🍂', label: 'Autumn Dry Leaf', category: 'nature' },
  { id: 'stk-mushroom', emoji: '🍄', label: 'Red Mushroom', category: 'nature' },
  { id: 'stk-moon-crescent', emoji: '🌙', label: 'Crescent Moon', category: 'nature' },
  { id: 'stk-sun-bright', emoji: '☀️', label: 'Bright Sun', category: 'nature' },
  { id: 'stk-sun-clouds', emoji: '⛅', label: 'Sun Behind Clouds', category: 'nature' },
  { id: 'stk-rainbow', emoji: '🌈', label: 'Magical Rainbow', category: 'nature' },
  { id: 'stk-ocean-wave', emoji: '🌊', label: 'Blue Ocean Wave', category: 'nature' },
  { id: 'stk-cloud', emoji: '☁️', label: 'Fluffy White Cloud', category: 'nature' },
  { id: 'stk-hyacinth', emoji: '🪻', label: 'Purple Hyacinth', category: 'nature' },
  { id: 'stk-potted-plant', emoji: '🪴', label: 'Potted Houseplant', category: 'nature' },
  { id: 'stk-rice-grain', emoji: '🌾', label: 'Ear of Rice', category: 'nature' },
  { id: 'stk-soap-bubbles', emoji: '🫧', label: 'Floating Bubbles', category: 'nature' },
  { id: 'stk-feather', emoji: '🪶', label: 'Soft White Feather', category: 'nature' },
  { id: 'stk-ringed-planet', emoji: '🪐', label: 'Ringed Planet', category: 'nature' },
  { id: 'stk-shooting-star', emoji: '🌠', label: 'Shooting Star', category: 'nature' }
];

export const TEMPLATE_CARDS_GALLERY = [
  {
    id: 'tpl-yellow-gingham-bow',
    title: 'Yellow Gingham & Bow',
    tagline: 'Sweet sunshine & coquette bow.',
    occasion: 'birthday',
    category: 'Birthday',
    recipientName: 'Eleanor',
    senderName: 'With Love',
    message: 'Wishing you a day filled with sweetness, laughter, and endless lovely surprises! Here is to another wonderful adventure around the sun.',
    badge: 'Coquette Bow',
    coverTitle: 'Happy Birthday, Sunshine!',
    templateImage: '/templates/yellow_gingham_bow.png',
    theme: {
      ...THEME_PRESETS[0],
      accentColor: '#e11d48',
      textColor: '#4a0717',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-sunshine-plumeria',
    title: 'Sunshine & Plumeria',
    tagline: 'Blooming with warmth & gratitude.',
    occasion: 'thankyou',
    category: 'Thank You',
    recipientName: 'Dearest Friend',
    senderName: 'Gratefully Yours',
    message: 'Thank you from the bottom of my heart for your kindness, bright smile, and warm support. You made my days so special!',
    badge: 'Floral Glow',
    coverTitle: 'Thank You So Very Much!',
    templateImage: '/templates/sunshine_plumeria.png',
    theme: {
      ...THEME_PRESETS[4],
      accentColor: '#d97706',
      textColor: '#451a03',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-red-gingham-grid',
    title: 'Red Gingham Picnic',
    tagline: 'Life is sweeter together.',
    occasion: 'friendship',
    category: 'Friendship',
    recipientName: 'Bestie',
    senderName: 'Your Partner in Fun',
    message: 'Thank you for all the laughter, coffee chats, silly jokes, and unconditional love. You make life so much brighter!',
    badge: 'Picnic Sweet',
    coverTitle: 'Best Friends Forever & Always',
    templateImage: '/templates/red_gingham_grid.png',
    theme: {
      ...THEME_PRESETS[1],
      accentColor: '#9a0002',
      textColor: '#4a0717',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-pink-gingham-dream',
    title: 'Pink Gingham Dream',
    tagline: 'Soft hearts & warm dreams.',
    occasion: 'justbecause',
    category: 'Just Because',
    recipientName: 'Sweet Soul',
    senderName: 'Thinking of You',
    message: 'Just wanted to send a little love and remind you how incredible, talented, and deeply appreciated you are. Keep shining bright!',
    badge: 'Cozy Dream',
    coverTitle: 'Just Because You Are Wonderful',
    templateImage: '/templates/pink_gingham_dream.png',
    theme: {
      ...THEME_PRESETS[3],
      accentColor: '#e11d48',
      textColor: '#4c0519',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-vintage-parchment-bow',
    title: 'Vintage Parchment & Silk Bow',
    tagline: 'Forever written in my heart.',
    occasion: 'love',
    category: 'Love',
    recipientName: 'My Sweetheart',
    senderName: 'Yours Forever',
    message: 'Every moment with you feels like sweet poetry. Thank you for filling my days with warmth, gentle romance, and boundless love.',
    badge: 'Timeless Love',
    coverTitle: "You're so special to me",
    templateImage: '/templates/vintage_parchment_bow.png',
    theme: {
      ...THEME_PRESETS[2],
      accentColor: '#ffccd5',
      textColor: '#fff0f2',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-spiderman-grid',
    title: 'Spiderman Notebook',
    tagline: 'Your friendly neighborhood bestie.',
    occasion: 'friendship',
    category: 'Friendship',
    recipientName: 'Hero',
    senderName: 'Your Biggest Fan',
    message: 'With great friendship comes great adventures! Always proud of you, superhero.',
    badge: 'Superhero Grid',
    coverTitle: 'You Are Truly Amazing!',
    templateImage: '/templates/spiderman_grid.png',
    theme: {
      ...THEME_PRESETS[1],
      accentColor: '#9a0002',
      textColor: '#4a0717',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-spiderman-kitty-kisses',
    title: 'Spidey & Kitty Kisses',
    tagline: 'Sweet kisses & comic love.',
    occasion: 'love',
    category: 'Love',
    recipientName: 'My Kitty',
    senderName: 'Your Spidey',
    message: 'Sending you a million kisses wrapped in cute red ribbons! Forever entangled in your love.',
    badge: 'Sweet Kisses',
    coverTitle: 'A Million Kisses For You',
    templateImage: '/templates/spiderman_kitty_kisses.png',
    theme: {
      ...THEME_PRESETS[1],
      accentColor: '#c81e3b',
      textColor: '#3b0914',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-spiderman-kitty-web',
    title: 'Upside-Down Spidey Love',
    tagline: 'Flipping for you every day.',
    occasion: 'love',
    category: 'Love',
    recipientName: 'My Heart',
    senderName: 'Yours Truly',
    message: 'Falling upside-down in love with you all over again. You make my world spin with happiness!',
    badge: 'Romantic Kiss',
    coverTitle: 'Flipping In Love With You',
    templateImage: '/templates/spiderman_kitty_web.png',
    theme: {
      ...THEME_PRESETS[1],
      accentColor: '#9a0002',
      textColor: '#4a0717',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-snoopy-green-gingham',
    title: 'Snoopy Garden Gingham',
    tagline: 'Peace, flowers & warm puppy hugs.',
    occasion: 'friendship',
    category: 'Friendship',
    recipientName: 'Best Friend',
    senderName: 'Warm Hugs',
    message: 'Just like Snoopy picking flowers in the morning grass, you always bring a gentle smile to my face.',
    badge: 'Cozy Snoopy',
    coverTitle: 'Sending Smiles & Warm Hugs',
    templateImage: '/templates/snoopy_green_gingham.png',
    theme: {
      ...THEME_PRESETS[4],
      accentColor: '#15803d',
      textColor: '#14532d',
      cardPattern: 'none'
    },
    stickers: []
  },
  {
    id: 'tpl-fingerprint-heart-cats',
    title: 'Handmade Heart & Kittens',
    tagline: 'Two little souls, one sweet heart.',
    occasion: 'love',
    category: 'Love',
    recipientName: 'Sweetheart',
    senderName: 'Forever & Always',
    message: 'Our fingerprints made a heart, and our love made a home. So blessed to have you in my arms.',
    badge: 'Handmade Love',
    coverTitle: 'You & Me Forever',
    templateImage: '/templates/fingerprint_heart_cats.png',
    theme: {
      ...THEME_PRESETS[0],
      accentColor: '#9a0002',
      textColor: '#3b0914',
      cardPattern: 'none'
    },
    stickers: []
  }
];

export const WISH_PROMPTS = {
  birthday: [
    {
      tone: 'Sweet & Warm',
      title: 'Happy Birthday, Sweet Soul!',
      message: 'Wishing you a day filled with sweetness, laughter, and endless lovely surprises! May your year ahead be as delightful as cherry pie!'
    },
    {
      tone: 'Joyful & Fun',
      title: 'Cheers to Another Fabulous Year!',
      message: 'Happy Birthday! May your cake be huge, your presents plentiful, and your smiles infinite. Let the sweetest celebrations begin!'
    }
  ],
  love: [
    {
      tone: 'Romantic & Deep',
      title: 'Forever Yours, Always Beside You',
      message: 'Every moment with you feels like sweet poetry. Thank you for filling my days with warmth, giggles, and boundless love. Happy Anniversary, my heart!'
    },
    {
      tone: 'Sweet & Cute',
      title: "You're My Favorite Person in the World",
      message: 'In a world of billions, my heart will always choose you. Here is to our laughter, warm hugs, and all our sweet adventures together!'
    }
  ],
  friendship: [
    {
      tone: 'Heartfelt',
      title: 'So Lucky to Have You as My Bestie!',
      message: 'Life is so much sweeter, louder, and funnier with a friend like you. Thank you for all the shared memories, sweet chats, and unconditional love!'
    }
  ],
  justbecause: [
    {
      tone: 'Gentle & Encouraging',
      title: 'Just a Little Sweet Reminder',
      message: 'Thinking of you today and sending you the warmest hugs. Remember that good things are coming your way and you are doing amazingly well!'
    }
  ],
  thankyou: [
    {
      tone: 'Warm Gratitude',
      title: 'Thank You From the Bottom of My Heart',
      message: 'Words cannot express how thankful I am for your kindness, generosity, and sweet support. You have made such a positive difference in my life!'
    }
  ],
  dreams: [
    {
      tone: 'Cozy Lullaby',
      title: 'Sweet Dreams & Starry Night',
      message: 'May your night be restful, peaceful, and filled with the sweetest dreams. Wake up tomorrow with a bright and joyful smile!'
    }
  ],
  custom: [
    {
      tone: 'Celebratory',
      title: 'A Little Card With Big Feelings',
      message: 'Sending you sweet vibes, huge smiles, and warmest love for today and all the beautiful days ahead!'
    }
  ]
};

export const ENVELOPE_COLORS = [
  { id: 'cherry', label: 'Cherry Cola', front: '#6e0d25', flap: '#881030', inner: '#4a0717', wax: '#c81e3b' },
  { id: 'vanilla', label: 'Cream Vanilla', front: '#efe6de', flap: '#f7efe5', inner: '#ebdcd0', wax: '#9a0002' },
  { id: 'blush', label: 'Sweet Blush', front: '#f8c8ce', flap: '#fdeaea', inner: '#f6b8c0', wax: '#c81e3b' },
  { id: 'espresso', label: 'Dark Mocha', front: '#301c1b', flap: '#452827', inner: '#221312', wax: '#d97706' }
];
