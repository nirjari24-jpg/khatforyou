// AI Story to Animated Scenes Service
// Provides intelligent location breakdown & story directing with zero-dependency fallback for production static hosting

export const generateStoryScenes = async ({ story = '', mood = 'romantic', recipientName = 'Someone Special' }) => {
  // 1. First attempt to call local backend API if available
  try {
    const res = await fetch('/api/story-to-timeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ story, mood, recipientName })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.scenes) && data.scenes.length > 0) {
        return data.scenes;
      }
    }
  } catch (err) {
    console.info('Server API not available in static host, falling back to client story director engine:', err.message);
  }

  // 2. Client-side Story Director Engine (Runs everywhere: Vercel, Netlify, GitHub Pages, offline)
  const rawParagraphs = story
    .split(/\n\n|\n|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 6);

  const detectLocation = (text, idx) => {
    const lower = text.toLowerCase();
    if (lower.includes('coffee') || lower.includes('cafe') || lower.includes('bakery') || lower.includes('scone') || lower.includes('tart') || lower.includes('tea') || lower.includes('pastry')) {
      return {
        name: 'Cozy Corner Cafe & Bakery',
        desc: 'Warm wooden counter, pastry display, vintage window with gentle steam and rain',
        timeOfDay: 'day',
        weather: 'rain',
        stickers: ['☕', '🥐']
      };
    }
    if (lower.includes('bridge') || lower.includes('walk') || lower.includes('street') || lower.includes('pavement') || lower.includes('stroll')) {
      return {
        name: 'Historic River Stone Bridge',
        desc: 'Cobblestone pathway, old iron lamp posts, gentle evening lights reflecting on water',
        timeOfDay: 'golden_hour',
        weather: 'sunset_glow',
        stickers: ['🌸', '✨']
      };
    }
    if (lower.includes('rooftop') || lower.includes('star') || lower.includes('night') || lower.includes('moon') || lower.includes('confess')) {
      return {
        name: 'Moonlit City Rooftop',
        desc: 'Fairy lights draped over brick balustrades under a deep starry night sky',
        timeOfDay: 'night',
        weather: 'none',
        stickers: ['🌙', '✨']
      };
    }
    if (lower.includes('beach') || lower.includes('sea') || lower.includes('ocean') || lower.includes('wave') || lower.includes('sand')) {
      return {
        name: 'Serene Coastal Shoreline',
        desc: 'Gentle ocean waves lapping golden sand with distant warm lighthouse beam',
        timeOfDay: 'golden_hour',
        weather: 'sunset_glow',
        stickers: ['🌊', '🐚']
      };
    }
    if (lower.includes('park') || lower.includes('flower') || lower.includes('tree') || lower.includes('garden') || lower.includes('blossom')) {
      return {
        name: 'Blossoming Cherry Garden',
        desc: 'Pink petal canopy, rustic wooden bench, sunlight filtering through lush branches',
        timeOfDay: 'day',
        weather: 'petals',
        stickers: ['🌸', '🍃']
      };
    }
    if (lower.includes('car') || lower.includes('road') || lower.includes('drive') || lower.includes('trip')) {
      return {
        name: 'Scenic Countryside Highway',
        desc: 'Winding road through rolling green hills with golden sun rays cutting through clouds',
        timeOfDay: 'golden_hour',
        weather: 'none',
        stickers: ['🚗', '🌾']
      };
    }
    if (lower.includes('snow') || lower.includes('winter') || lower.includes('cold') || lower.includes('cabin')) {
      return {
        name: 'Snowy Alpine Cabin Porch',
        desc: 'Warm glowing windows, wooden porch covered in fresh fluffy snow',
        timeOfDay: 'day',
        weather: 'snow',
        stickers: ['❄️', '☕']
      };
    }

    const defaultLocations = [
      { name: 'Warm European Old Town Street', desc: 'Cobblestone lanes, boutique flower stalls, warm golden lantern light', timeOfDay: 'day', weather: 'rain', stickers: ['🍒', '🎀'] },
      { name: 'Sunset Riverside Boardwalk', desc: 'Wooden plank path along water with rose-tinted twilight glow', timeOfDay: 'golden_hour', weather: 'sunset_glow', stickers: ['🌅', '💖'] },
      { name: 'Cozy Library Reading Nook', desc: 'Tall mahogany bookshelves, stained glass arched windows, warm reading lamps', timeOfDay: 'day', weather: 'none', stickers: ['📖', '🕯️'] },
      { name: 'Starlit Gazebo Overlook', desc: 'Ornate ivory pavilion wrapped in ivy overlooking city skyline at night', timeOfDay: 'night', weather: 'none', stickers: ['✨', '💌'] }
    ];
    return defaultLocations[idx % defaultLocations.length];
  };

  const chunks = rawParagraphs.length > 0 ? rawParagraphs : [
    'We met on a chilly rainy morning when we reached for the same table at the corner bakery.',
    'We walked across the old stone bridge sharing memories and talking about our dreams.',
    `And looking up at the stars, I knew my heart would always belong with you, ${recipientName} 💕`
  ];

  return chunks.map((text, idx) => {
    const loc = detectLocation(text, idx);
    const duration = Math.max(4.0, Math.min(6.5, (text.split(' ').length * 0.3) + 2.5));
    const transition = idx % 3 === 0 ? 'fade' : idx % 3 === 1 ? 'slide' : 'zoom';
    const bgPattern = idx % 2 === 0 ? 'gingham-pink' : 'gingham-red';
    const bgGrad = idx % 2 === 1
      ? 'linear-gradient(135deg, #fdf2f4 0%, #fae1e5 100%)'
      : 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)';

    return {
      id: 'sc_ai_' + Date.now() + '_' + idx,
      order: idx + 1,
      title: `Scene ${idx + 1}: ${loc.name}`,
      duration: duration,
      background: {
        gradient: bgGrad,
        pattern: bgPattern
      },
      visual: {
        setting: 'street_coffee_stall',
        locationName: loc.name,
        locationDescription: loc.desc,
        settingPrompt: `${loc.name}, ${loc.desc}, cozy storybook illustration, soft warm colors, no people, clean background`,
        customImageUrl: null,
        weather: loc.weather || 'none',
        timeOfDay: loc.timeOfDay || 'day',
        characters: [
          { role: 'casual_01', position: 'left', x: 26, bottom: 14, scale: 1, flip: false },
          { role: 'casual_04', position: 'right', x: 66, bottom: 14, scale: 1, flip: true }
        ],
        props: [],
        camera: { motion: 'slow_zoom_in' }
      },
      transition: transition,
      elements: [
        {
          id: `el_ai_title_${idx}`,
          type: 'text',
          content: loc.name,
          x: 50,
          y: 18,
          width: 330,
          height: 38,
          rotation: 0,
          fontFamily: "'Fraunces', serif",
          fontSize: 20,
          color: '#6e0d25',
          animation: { name: 'fadeIn', delay: 0.2, duration: 0.6, loop: false }
        },
        {
          id: `el_ai_txt_${idx}`,
          type: 'text',
          content: text,
          x: 50,
          y: 44,
          width: 330,
          height: 100,
          rotation: 0,
          fontFamily: "'Caveat', cursive",
          fontSize: 23,
          color: '#4a0717',
          animation: { name: 'typewriter', delay: 0.5, duration: 2.2, loop: false }
        },
        ...(loc.stickers || ['🍒', '🎀']).map((stk, sIdx) => ({
          id: `el_ai_stk_${idx}_${sIdx}`,
          type: 'sticker',
          content: stk,
          x: sIdx === 0 ? 35 : 65,
          y: 76,
          width: 58,
          height: 58,
          rotation: sIdx === 0 ? -6 : 6,
          fontFamily: 'inherit',
          fontSize: 44,
          color: '#9a0002',
          animation: {
            name: sIdx === 0 ? 'popIn' : 'float',
            delay: 1.0 + (sIdx * 0.3),
            duration: 1.5,
            loop: sIdx === 1
          }
        }))
      ]
    };
  });
};
