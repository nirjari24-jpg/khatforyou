// Client-side image processing utility to handle multi-image uploads,
// compression, thumbnail creation, and reliable Base64 storage.

export const processUploadedImage = (file, maxWidth = 1000, quality = 0.88) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Please upload a valid image file.'));
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Scale down if larger than maxWidth while maintaining aspect ratio
        if (width > maxWidth || height > maxWidth) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxWidth) / height);
            height = maxWidth;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality);
        
        resolve({
          id: 'asset_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          name: file.name || 'Uploaded Photo',
          url: compressedDataUrl,
          width,
          height,
          sizeBytes: Math.round((compressedDataUrl.length * 3) / 4),
          createdAt: new Date().toISOString()
        });
      };

      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = readerEvent.target.result;
    };

    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
};

// Generate high quality background illustration matching user location & story atmosphere
export const generateSceneBackground = async ({
  locationName = 'Cozy Dreamy Setting',
  description = '',
  mood = 'romantic',
  timeOfDay = 'day',
  referenceImage = null,
  seed = null
} = {}) => {
  const currentSeed = seed || Math.floor(Math.random() * 1000000);

  // Construct art style prompt tailored to Khat For You aesthetic:
  // soft storybook watercolor illustration, warm lighting, Makoto Shinkai / Studio Ghibli ambiance, clean background without people
  const timeDetails = timeOfDay === 'night'
    ? 'night time, starry sky, deep indigo and violet ambient lighting, glowing warm street lamps and fairy lights'
    : timeOfDay === 'golden_hour'
    ? 'golden hour sunset, warm peach and amber sunlight, glowing romantic dusk reflections'
    : 'soft gentle daytime, warm morning sunlight, pastel tones, cozy atmosphere';

  const basePrompt = `${locationName}. ${description || 'cozy atmospheric environment'}. ${timeDetails}. Cozy storybook background illustration, aesthetic anime background art, soft pastel watercolor digital painting, warm European romantic ambiance, highly detailed scenery, wide angle shot, cinematic lighting, peaceful and heartwarming mood, no people, no characters, clean background only, masterpiece, 8k resolution`;

  // First try local Vite server proxy (/api/generate-background)
  try {
    const serverRes = await fetch('/api/generate-background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: basePrompt,
        locationName,
        description,
        mood,
        timeOfDay,
        seed: currentSeed
      })
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      if (data.success && data.imageUrl) {
        return {
          success: true,
          imageUrl: data.imageUrl,
          locationName,
          seed: currentSeed,
          prompt: basePrompt,
          isAI: true
        };
      }
    }
  } catch (srvErr) {
    console.info('Server proxy background gen not available, using client direct engine:', srvErr.message);
  }

  // Client-side direct call to Pollinations AI (free, reliable, instant flux model)
  try {
    const encodedPrompt = encodeURIComponent(basePrompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=768&height=1024&nologo=true&seed=${currentSeed}&model=flux`;

    // Fetch the image and convert to Blob -> Base64 data URL for permanent offline retention
    const imgRes = await fetch(pollinationsUrl, { mode: 'cors' });
    if (imgRes.ok) {
      const blob = await imgRes.blob();
      const base64Url = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      return {
        success: true,
        imageUrl: base64Url,
        locationName,
        seed: currentSeed,
        prompt: basePrompt,
        isAI: true
      };
    }
  } catch (pollinationsErr) {
    console.warn('Pollinations client fetch error:', pollinationsErr.message);
  }

  // Graceful artistic SVG procedural fallback if completely offline
  return {
    success: true,
    imageUrl: createFallbackBackground(locationName, timeOfDay),
    locationName,
    seed: currentSeed,
    prompt: basePrompt,
    isFallback: true
  };
};

// Generates an atmospheric SVG canvas DataURL as an offline fallback
export const createFallbackBackground = (locationName, timeOfDay = 'day') => {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';

  const gradStart = isNight ? '#1e0817' : isGolden ? '#fbcfe8' : '#fffdf9';
  const gradMid = isNight ? '#3b0914' : isGolden ? '#fed7aa' : '#fdeaea';
  const gradEnd = isNight ? '#12030a' : isGolden ? '#fca5a5' : '#ebdcd0';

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
      ${escapeXml(locationName)}
    </text>
    <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="${isNight ? '#fed7aa' : '#883144'}" font-family="'Caveat', cursive" font-size="20" opacity="0.75">
      Atmospheric Custom Setting
    </text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const escapeXml = (unsafe) => {
  return String(unsafe).replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
};

