// Data model and presets for Khat For You Animated Letters

export const OPEN_WHEN_PRESETS = [
  { id: 'miss_me', label: 'Open when you miss me', icon: '', mood: 'romantic' },
  { id: 'birthday', label: 'Open on your birthday', icon: '', mood: 'celebratory' },
  { id: 'cant_sleep', label: 'Open when you can’t sleep', icon: '', mood: 'gentle' },
  { id: 'need_smile', label: 'Open when you need a smile', icon: '', mood: 'cheerful' },
  { id: 'anniversary', label: 'Open for our anniversary', icon: '', mood: 'romantic' },
  { id: 'just_because', label: 'Open whenever your heart desires', icon: '', mood: 'playful' }
];

export const TRANSITION_TYPES = [
  { id: 'fade', label: 'Gentle Fade', icon: '' },
  { id: 'slide', label: 'Booklet Slide', icon: '' },
  { id: 'flip', label: 'Page Flip', icon: '' },
  { id: 'zoom', label: 'Dreamy Zoom', icon: '' }
];

export const ELEMENT_ANIMATIONS = [
  { id: 'typewriter', label: 'Typewriter Text', type: 'text', description: 'Characters appear one by one like a handwritten note' },
  { id: 'fadeIn', label: 'Smooth Fade In', type: 'all', description: 'Gently appears in place' },
  { id: 'popIn', label: 'Pop Bounce', type: 'all', description: 'Bouncy pop entrance' },
  { id: 'slideUp', label: 'Slide Up', type: 'all', description: 'Floats smoothly upwards into position' },
  { id: 'float', label: 'Floating Sway', type: 'all', loopable: true, description: 'Gentle perpetual floating animation' },
  { id: 'wiggle', label: 'Cute Wiggle', type: 'all', loopable: true, description: 'Playful ribbon wiggle effect' },
  { id: 'sparkle', label: 'Gleam Sparkle', type: 'all', loopable: true, description: 'Subtle twinkling shimmer' }
];

export const ENVELOPE_STYLES = [
  { id: 'cherry_wax', name: 'Cherry Wax & Postmark', waxColor: '#9a0002', sealEmoji: '', stamp: 'cherry-airmail' },
  { id: 'rose_gold', name: 'Blush Velvet Ribbon', waxColor: '#c81e3b', sealEmoji: '', stamp: 'love-postmark' },
  { id: 'vintage_vanilla', name: 'Old Paris Letter', waxColor: '#78350f', sealEmoji: '', stamp: 'vintage-date' },
  { id: 'glitter_heart', name: 'Sparkling Heart Seal', waxColor: '#e11d48', sealEmoji: '', stamp: 'cherish-postmark' }
];

export const createDefaultSceneVisual = (overrides = {}) => ({
  setting: 'street_coffee_stall',
  locationName: '',
  locationDescription: '',
  customImageUrl: null,
  settingPrompt: '',
  weather: 'rain',
  timeOfDay: 'day',
  characters: [
    {
      role: 'casual_01',
      position: 'left',
      x: 26,
      bottom: 14,
      scale: 1,
      flip: false,
      entrance: 'walkIn',
      entranceDelay: 0.2,
      speechBubble: {
        enabled: true,
        text: "I was hoping you'd come...",
        type: 'speech',
        delay: 0.8
      }
    },
    {
      role: 'casual_04',
      position: 'right',
      x: 66,
      bottom: 14,
      scale: 1,
      flip: true,
      entrance: 'walkIn',
      entranceDelay: 0.5,
      speechBubble: {
        enabled: true,
        text: 'I wouldn’t miss this for the world!',
        type: 'speech',
        delay: 1.8
      }
    }
  ],
  props: [],
  camera: { motion: 'slow_zoom_in' },
  ...overrides
});

export const createDefaultScene = (order = 1, title = 'New Scene', visualOverrides = {}) => ({
  id: 'scene_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
  order,
  title,
  duration: 4.5,
  background: {
    gradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
    pattern: 'gingham-pink'
  },
  visual: createDefaultSceneVisual(visualOverrides),
  transition: 'fade',
  musicCue: null,
  elements: [
    {
      id: 'el_txt_' + Date.now(),
      type: 'text',
      content: 'Write your story moment here...',
      x: 50,
      y: 84,
      width: 360,
      height: 72,
      rotation: 0,
      fontFamily: "'Fraunces', serif",
      fontSize: 16,
      color: '#4a0717',
      animation: {
        name: 'typewriter',
        delay: 0.3,
        duration: 1.8,
        loop: false
      }
    }
  ]
});

export const SAMPLE_ANIMATED_LETTERS = [
  {
    id: 'anim_story_cherry_1',
    cardType: 'animated',
    title: 'The Day We Met',
    recipientName: 'Sarah',
    senderName: 'Alex with Love',
    theme: {
      id: 'cherry-vanilla-classic',
      name: 'Cherry Cola & Vanilla',
      bgGradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
      accentColor: '#9a0002',
      textColor: '#4a0717'
    },
    musicTrack: 'romantic',
    envelopeStyle: {
      id: 'cherry_wax',
      waxColor: '#9a0002',
      sealEmoji: '',
      openWhenTag: 'Open when you miss me',
      secretWord: '',
      unlockDate: null,
      stamp: 'cherry-airmail'
    },
    scenes: [
      {
        id: 'sc_1',
        order: 1,
        title: 'The Rainy Afternoon',
        duration: 4.5,
        visual: {
          setting: 'street_coffee_stall',
          weather: 'rain',
          timeOfDay: 'day',
          characters: [
            {
              role: 'casual_01',
              position: 'left',
              x: 26,
              bottom: 14,
              scale: 1,
              flip: false,
              entrance: 'walkIn',
              entranceDelay: 0.2,
              speechBubble: {
                enabled: true,
                text: "I was hoping you'd come... ☕",
                type: 'speech',
                delay: 0.8
              }
            },
            {
              role: 'casual_04',
              position: 'right',
              x: 66,
              bottom: 14,
              scale: 1,
              flip: true,
              entrance: 'walkIn',
              entranceDelay: 0.5,
              speechBubble: {
                enabled: true,
                text: "I wouldn't miss this! 💕",
                type: 'speech',
                delay: 1.8
              }
            }
          ],
          props: [],
          camera: { motion: 'slow_zoom_in' }
        },
        background: {
          gradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
          pattern: 'gingham-pink'
        },
        transition: 'fade',
        elements: [
          {
            id: 'sc1_txt_title',
            type: 'text',
            content: 'Chapter One: The Rainy Cafe\nIt was pouring rain outside. You walked in with the warmest smile I’d ever seen.',
            x: 50,
            y: 84,
            width: 360,
            height: 76,
            rotation: 0,
            fontFamily: "'Fraunces', serif",
            fontSize: 16,
            color: '#4a0717',
            animation: { name: 'typewriter', delay: 0.3, duration: 2.2, loop: false }
          }
        ]
      },
      {
        id: 'sc_2',
        order: 2,
        title: 'Laughing Under One Umbrella',
        duration: 5.0,
        visual: {
          setting: 'cafe_interior',
          weather: 'sunset_glow',
          timeOfDay: 'day',
          characters: [
            { role: 'casual_03', position: 'left' },
            { role: 'casual_02', position: 'right' }
          ],
          props: [],
          camera: { motion: 'slow_pan_right' }
        },
        background: {
          gradient: 'linear-gradient(135deg, #fdf2f4 0%, #fae1e5 100%)',
          pattern: 'gingham-red'
        },
        transition: 'slide',
        elements: [
          {
            id: 'sc2_txt_body',
            type: 'text',
            content: 'Our First Conversation\nWe shared warm muffins, lost track of two whole hours, and talked like we’d known each other forever.',
            x: 50,
            y: 84,
            width: 360,
            height: 76,
            rotation: 0,
            fontFamily: "'Fraunces', serif",
            fontSize: 16,
            color: '#4a0717',
            animation: { name: 'typewriter', delay: 0.4, duration: 2.3, loop: false }
          }
        ]
      },
      {
        id: 'sc_3',
        order: 3,
        title: 'And Now, Forever',
        duration: 5.5,
        visual: {
          setting: 'park',
          weather: 'petals',
          timeOfDay: 'golden_hour',
          characters: [
            { role: 'casual_07', position: 'left' },
            { role: 'casual_08', position: 'right' }
          ],
          props: [],
          camera: { motion: 'slow_zoom_in' }
        },
        background: {
          gradient: 'linear-gradient(135deg, #fff5f6 0%, #fedee3 100%)',
          pattern: 'gingham-pink'
        },
        transition: 'zoom',
        elements: [
          {
            id: 'sc3_txt_body',
            type: 'text',
            content: 'Some Feelings Last Forever\nThank you for being my favorite person and the sweetest adventure in my life. Endlessly yours!',
            x: 50,
            y: 84,
            width: 360,
            height: 76,
            rotation: 0,
            fontFamily: "'Playfair Display', serif",
            fontSize: 16,
            color: '#4a0717',
            animation: { name: 'typewriter', delay: 0.4, duration: 2.2, loop: false }
          }
        ]
      }
    ]
  }
];

export const normalizeAnimatedLetter = (data) => {
  if (!data) return SAMPLE_ANIMATED_LETTERS[0];
  return {
    id: data.id || 'anim_letter_' + Date.now(),
    cardType: 'animated',
    title: data.title || 'My Sweet Storybook',
    recipientName: data.recipientName || 'Someone Special',
    senderName: data.senderName || 'With Love',
    theme: data.theme || {
      id: 'cherry-vanilla-classic',
      name: 'Cherry Cola & Vanilla',
      bgGradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
      accentColor: '#9a0002',
      textColor: '#4a0717'
    },
    musicTrack: data.musicTrack || 'romantic',
    envelopeStyle: {
      id: data.envelopeStyle?.id || 'cherry_wax',
      waxColor: data.envelopeStyle?.waxColor || '#9a0002',
      sealEmoji: data.envelopeStyle?.sealEmoji || '',
      openWhenTag: data.envelopeStyle?.openWhenTag || 'Open when you miss me',
      secretWord: data.envelopeStyle?.secretWord || '',
      unlockDate: data.envelopeStyle?.unlockDate || null,
      stamp: data.envelopeStyle?.stamp || 'cherry-airmail'
    },
    scenes: (data.scenes && data.scenes.length > 0)
      ? data.scenes.map((sc, idx) => ({
          id: sc.id || `sc_${idx + 1}`,
          order: sc.order || idx + 1,
          title: sc.title || `Scene ${idx + 1}`,
          duration: typeof sc.duration === 'number' ? sc.duration : 4.5,
          visual: sc.visual ? {
            setting: sc.visual.setting || 'street_coffee_stall',
            weather: sc.visual.weather || 'none',
            timeOfDay: sc.visual.timeOfDay || 'day',
            characters: Array.isArray(sc.visual.characters) ? sc.visual.characters.map((c, cIdx) => {
              let role = c.role;
              if (role === 'person_a') role = 'casual_01';
              if (role === 'person_b') role = 'casual_04';
              const defaultPos = c.position || (cIdx === 0 ? 'left' : 'right');
              const defaultX = defaultPos === 'left' ? 26 : (defaultPos === 'right' ? 66 : 50);
              return {
                ...c,
                role,
                position: defaultPos,
                x: typeof c.x === 'number' ? c.x : defaultX,
                bottom: typeof c.bottom === 'number' ? c.bottom : (typeof c.y === 'number' ? c.y : 14),
                scale: typeof c.scale === 'number' ? c.scale : 1,
                flip: c.flip !== undefined ? Boolean(c.flip) : (defaultPos === 'right'),
                entrance: c.entrance || 'walkIn',
                entranceDelay: typeof c.entranceDelay === 'number' ? c.entranceDelay : (cIdx * 0.35),
                speechBubble: c.speechBubble ? {
                  enabled: c.speechBubble.enabled !== false,
                  text: c.speechBubble.text || '',
                  type: c.speechBubble.type || 'speech',
                  delay: typeof c.speechBubble.delay === 'number' ? c.speechBubble.delay : (0.8 + cIdx * 0.8)
                } : {
                  enabled: true,
                  text: cIdx === 0 ? "I was hoping you'd come... ☕" : (cIdx === 1 ? "I wouldn't miss this! 💕" : ''),
                  type: 'speech',
                  delay: 0.8 + cIdx * 1.0
                }
              };
            }) : [
              {
                role: 'casual_01',
                position: 'left',
                x: 26,
                bottom: 14,
                scale: 1,
                flip: false,
                entrance: 'walkIn',
                entranceDelay: 0.2,
                speechBubble: {
                  enabled: true,
                  text: "I was hoping you'd come...",
                  type: 'speech',
                  delay: 0.8
                }
              },
              {
                role: 'casual_04',
                position: 'right',
                x: 66,
                bottom: 14,
                scale: 1,
                flip: true,
                entrance: 'walkIn',
                entranceDelay: 0.5,
                speechBubble: {
                  enabled: true,
                  text: 'I wouldn’t miss this for the world!',
                  type: 'speech',
                  delay: 1.8
                }
              }
            ],
            props: Array.isArray(sc.visual.props) ? sc.visual.props.filter(p => p !== 'cups') : [],
            camera: sc.visual.camera || { motion: 'none' }
          } : createDefaultSceneVisual(),
          background: sc.background || {
            gradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
            pattern: 'gingham-pink'
          },
          transition: sc.transition || 'fade',
          musicCue: sc.musicCue || null,
          elements: (sc.elements || []).map((el, elIdx) => ({
            id: el.id || `el_${idx}_${elIdx}`,
            type: el.type || 'text',
            content: el.content || el.text || el.emoji || '',
            x: el.x !== undefined ? el.x : 50,
            y: el.y !== undefined ? el.y : 50,
            width: el.width || (el.type === 'sticker' ? 60 : 340),
            height: el.height || (el.type === 'sticker' ? 60 : 76),
            rotation: el.rotation || 0,
            fontFamily: el.fontFamily || "'Fraunces', serif",
            fontSize: el.fontSize || (el.type === 'sticker' ? 48 : 16),
            color: el.color || '#4a0717',
            animation: el.animation || {
              name: el.type === 'text' ? 'typewriter' : 'popIn',
              delay: 0.3 * elIdx,
              duration: 1.2,
              loop: false
            }
          }))
        }))
      : [createDefaultScene(1, 'Beginning')]
  };
};

export const createBlankAnimatedLetter = (title = 'My Animated Letter') => ({
  id: 'anim_story_' + Date.now(),
  cardType: 'animated',
  title,
  recipientName: 'Sarah',
  senderName: 'With Love',
  theme: {
    id: 'cherry-vanilla-classic',
    name: 'Cherry Cola & Vanilla',
    bgGradient: 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
    accentColor: '#9a0002',
    textColor: '#4a0717'
  },
  musicTrack: 'romantic',
  envelopeStyle: {
    id: 'cherry_wax',
    waxColor: '#9a0002',
    sealEmoji: '',
    openWhenTag: 'Open when you miss me',
    secretWord: '',
    unlockDate: null,
    stamp: 'cherry-airmail'
  },
  scenes: [
    createDefaultScene(1, 'Scene 1', { props: [] })
  ]
});

