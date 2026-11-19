/**
 * Khat For You - Server-side AI Story Timeline & Background Generator
 * Unified handler used across Vite Dev Server and Production Node Server.
 */

export async function handleStoryToTimeline(req, res, readBody) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await readBody();
    const { story = '', mood = 'romantic', recipientName = 'Someone Special' } = body || {};

    const geminiKey = process.env.GEMINI_API_KEY;
    let generatedScenes = null;

    // 1. If Gemini API Key is present in environment, call Gemini
    if (geminiKey) {
      try {
        const prompt = `You are an expert storybook director and location scout for "Khat For You" aesthetic animated story studio (burgundy, pink gingham, warm cozy storybook illustrations).
Analyze the provided story. Identify EVERY distinct physical location or setting in the narrative (do NOT impose an arbitrary limit; extract a scene for every distinct location mentioned or implied, in story order).
Recipient: ${recipientName}. Mood: ${mood}.
Story:
"${story}"

Return strictly valid JSON in this exact structure without markdown ticks:
{
  "title": "Story Title",
  "scenes": [
    {
      "title": "Scene 1 Title",
      "locationName": "Specific Location Name (e.g. Cozy Corner Bakery, Autumn River Bridge)",
      "locationDescription": "Sensory visual description of the environment",
      "settingPrompt": "Detailed visual background prompt, cozy storybook illustration, no people, clean background",
      "timeOfDay": "day" or "golden_hour" or "night",
      "weather": "rain" or "snow" or "petals" or "sunset_glow" or "none",
      "duration": 4.5,
      "transition": "fade" or "slide" or "zoom",
      "mood": "romantic",
      "backgroundPattern": "gingham-pink",
      "text": "The heartfelt narration or dialogue for this moment",
      "stickers": ["🍒", "☕"],
      "animation": "typewriter"
    }
  ]
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' }
            })
          }
        );

        if (response.ok) {
          const data = await response.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            if (Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
              generatedScenes = parsed.scenes;
            }
          }
        }
      } catch (llmErr) {
        console.warn('Gemini LLM call failed, falling back to smart storyteller:', llmErr.message);
      }
    }

    // 2. High quality romantic heuristic location breakdown fallback if no API key or call failed
    if (!generatedScenes || generatedScenes.length === 0) {
      const rawParagraphs = story
        .split(/\n\n|\n|(?<=[.!?])\s+(?=[A-Z])/)
        .map((s) => s.trim())
        .filter((s) => s.length > 8);

      const detectLocation = (text, idx) => {
        const lower = text.toLowerCase();
        if (lower.includes('coffee') || lower.includes('cafe') || lower.includes('bakery') || lower.includes('scone') || lower.includes('tart') || lower.includes('tea')) {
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

        const defaults = [
          { name: 'Warm European Old Town Street', desc: 'Cobblestone lanes, boutique flower stalls, warm golden lantern light', timeOfDay: 'day', weather: 'rain', stickers: ['🍒', '🎀'] },
          { name: 'Sunset Riverside Boardwalk', desc: 'Wooden plank path along water with rose-tinted twilight glow', timeOfDay: 'golden_hour', weather: 'sunset_glow', stickers: ['🌅', '💖'] },
          { name: 'Cozy Library Reading Nook', desc: 'Tall mahogany bookshelves, stained glass arched windows, warm reading lamps', timeOfDay: 'day', weather: 'none', stickers: ['📖', '🕯️'] },
          { name: 'Starlit Gazebo Overlook', desc: 'Ornate ivory pavilion wrapped in ivy overlooking city skyline at night', timeOfDay: 'night', weather: 'none', stickers: ['✨', '💌'] }
        ];

        return defaults[idx % defaults.length];
      };

      const chunks = rawParagraphs.length > 0 ? rawParagraphs : [
        'We met on a chilly rainy morning when we reached for the same table at the corner bakery.',
        'We walked across the old stone bridge sharing memories and talking about our hopes.',
        `And looking up at the stars, I knew my heart would always belong with you, ${recipientName} ♥`
      ];

      generatedScenes = chunks.map((text, idx) => {
        const loc = detectLocation(text, idx);
        return {
          title: `Scene ${idx + 1}: ${loc.name}`,
          locationName: loc.name,
          locationDescription: loc.desc,
          settingPrompt: `${loc.name}, ${loc.desc}, cozy storybook illustration, soft warm colors, no people, clean background`,
          timeOfDay: loc.timeOfDay,
          weather: loc.weather,
          duration: Math.max(4.0, Math.min(6.5, (text.split(' ').length * 0.3) + 2.5)),
          transition: idx % 3 === 0 ? 'fade' : idx % 3 === 1 ? 'slide' : 'zoom',
          mood: mood,
          backgroundPattern: idx % 2 === 0 ? 'gingham-pink' : 'gingham-red',
          text: text,
          stickers: loc.stickers,
          animation: 'typewriter'
        };
      });
    }

    // 3. Convert into unified Khat Scene schema with visual layer
    const finalScenes = generatedScenes.map((sc, sIdx) => ({
      id: 'sc_ai_' + Date.now() + '_' + sIdx,
      order: sIdx + 1,
      title: sc.title || `Scene ${sIdx + 1}: ${sc.locationName || 'Story Moment'}`,
      duration: sc.duration || 4.5,
      background: {
        gradient: sIdx % 2 === 1 ? 'linear-gradient(135deg, #fdf2f4 0%, #fae1e5 100%)' : 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)',
        pattern: sc.backgroundPattern || 'gingham-pink'
      },
      visual: {
        setting: sc.locationName ? 'custom' : 'street_coffee_stall',
        locationName: sc.locationName || 'Custom Location',
        locationDescription: sc.locationDescription || '',
        settingPrompt: sc.settingPrompt || '',
        customImageUrl: sc.customImageUrl || null,
        weather: sc.weather || 'none',
        timeOfDay: sc.timeOfDay || 'day',
        characters: [
          { role: 'casual_01', position: 'left' },
          { role: 'casual_04', position: 'right' }
        ],
        props: [],
        camera: { motion: 'slow_zoom_in' }
      },
      transition: sc.transition || 'fade',
      elements: [
        {
          id: `el_ai_title_${sIdx}`,
          type: 'text',
          content: sc.locationName || sc.title || `Scene ${sIdx + 1}`,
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
          id: `el_ai_txt_${sIdx}`,
          type: 'text',
          content: sc.text,
          x: 50,
          y: 44,
          width: 330,
          height: 100,
          rotation: 0,
          fontFamily: "'Caveat', cursive",
          fontSize: 23,
          color: '#4a0717',
          animation: { name: sc.animation || 'typewriter', delay: 0.5, duration: 2.2, loop: false }
        },
        ...(sc.stickers || ['🍒', '🎀']).map((stk, stkIdx) => ({
          id: `el_ai_stk_${sIdx}_${stkIdx}`,
          type: 'sticker',
          content: stk,
          x: stkIdx === 0 ? 35 : 65,
          y: 76,
          width: 58,
          height: 58,
          rotation: stkIdx === 0 ? -6 : 6,
          fontFamily: 'inherit',
          fontSize: 44,
          color: '#9a0002',
          animation: {
            name: stkIdx === 0 ? 'popIn' : 'float',
            delay: 1.0 + (stkIdx * 0.3),
            duration: 1.5,
            loop: stkIdx === 1
          }
        }))
      ]
    }));

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, scenes: finalScenes }));
  } catch (err) {
    console.error('Timeline generation error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: err.message }));
  }
}

export async function handleGenerateBackground(req, res, readBody) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: 'Method not allowed' }));
    return;
  }

  try {
    const body = await readBody();
    const {
      prompt = '',
      locationName = 'Cozy Setting',
      timeOfDay = 'day',
      seed = Math.floor(Math.random() * 1000000)
    } = body || {};

    const openaiKey = process.env.OPENAI_API_KEY;

    // 1. If OpenAI key available, call DALL-E 3
    if (openaiKey) {
      try {
        const aiRes = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt: prompt,
            n: 1,
            size: '1024x1024',
            response_format: 'b64_json'
          })
        });

        if (aiRes.ok) {
          const data = await aiRes.json();
          const b64 = data?.data?.[0]?.b64_json;
          if (b64) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({
              success: true,
              imageUrl: `data:image/png;base64,${b64}`,
              source: 'openai-dalle3'
            }));
            return;
          }
        }
      } catch (oaiErr) {
        console.warn('OpenAI DALL-E 3 failed, falling back to Pollinations:', oaiErr.message);
      }
    }

    // 2. Pollinations flux generation
    try {
      const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=1024&nologo=true&seed=${seed}&model=flux`;
      const pRes = await fetch(pollinationsUrl, { signal: AbortSignal.timeout(3500) });
      if (pRes.ok) {
        const arrayBuf = await pRes.arrayBuffer();
        const b64 = Buffer.from(arrayBuf).toString('base64');
        const mime = pRes.headers.get('content-type') || 'image/jpeg';
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          success: true,
          imageUrl: `data:${mime};base64,${b64}`,
          source: 'pollinations-flux'
        }));
        return;
      }
    } catch (pollErr) {
      console.warn('Pollinations fetch error:', pollErr.message);
    }

    // 3. Fallback to procedural SVG background if image providers are unavailable
    const fallbackSvg = createProceduralSvg(locationName, timeOfDay);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: true,
      imageUrl: fallbackSvg,
      source: 'procedural-fallback',
      isFallback: true
    }));
  } catch (imgErr) {
    console.error('Background generation error:', imgErr);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, error: imgErr.message }));
  }
}

function createProceduralSvg(locationName, timeOfDay = 'day') {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';

  const gradStart = isNight ? '#1e0817' : isGolden ? '#fbcfe8' : '#fffdf9';
  const gradMid = isNight ? '#3b0914' : isGolden ? '#fed7aa' : '#fdeaea';
  const gradEnd = isNight ? '#12030a' : isGolden ? '#fca5a5' : '#ebdcd0';

  const escaped = String(locationName).replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${gradStart}"/>
        <stop offset="50%" stop-color="${gradMid}"/>
        <stop offset="100%" stop-color="${gradEnd}"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="40%" r="50%">
        <stop offset="0%" stop-color="${isNight ? '#fde047' : '#ffffff'}" stop-opacity="${isNight ? '0.2' : '0.4'}"/>
        <stop offset="100%" stop-color="${isNight ? '#1e0817' : '#ffffff'}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bgGrad)"/>
    <circle cx="384" cy="400" r="320" fill="url(#glow)"/>
    <g opacity="0.6">
      <path d="M0 680 Q 200 640 400 670 T 768 660 L 768 1024 L 0 1024 Z" fill="${isNight ? '#0d0208' : '#d8b4b8'}"/>
      <path d="M0 760 Q 300 710 600 740 T 768 730 L 768 1024 L 0 1024 Z" fill="${isNight ? '#050103' : '#b27a82'}"/>
    </g>
    <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="${isNight ? '#fdeaea' : '#6e0d25'}" font-family="'Fraunces', serif" font-size="28" font-weight="bold" opacity="0.85">
      ${escaped}
    </text>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="${isNight ? '#fed7aa' : '#883144'}" font-family="'Caveat', cursive" font-size="20" opacity="0.75">
      Atmospheric Setting
    </text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
