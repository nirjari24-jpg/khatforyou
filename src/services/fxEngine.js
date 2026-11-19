import confetti from 'canvas-confetti';

export const triggerFX = (type = 'confetti', customOrigin = null) => {
  if (type === 'confetti') {
    // Multi-stage rainbow confetti explosion
    const count = 200;
    const defaults = {
      origin: { y: 0.7 }
    };

    function fire(particleRatio, opts) {
      confetti({
        ...defaults,
        ...opts,
        particleCount: Math.floor(count * particleRatio)
      });
    }

    fire(0.25, {
      spread: 26,
      startVelocity: 55,
    });
    fire(0.2, {
      spread: 60,
    });
    fire(0.35, {
      spread: 100,
      decay: 0.91,
      scalar: 0.8
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 25,
      decay: 0.92,
      scalar: 1.2
    });
    fire(0.1, {
      spread: 120,
      startVelocity: 45,
    });
  } else if (type === 'hearts') {
    // Romantic floating heart bursts
    let heartShape = null;
    try {
      if (typeof confetti.shapeFromPath === 'function') {
        heartShape = confetti.shapeFromPath({
          path: 'M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z'
        });
      } else if (typeof confetti.shapeFromText === 'function') {
        heartShape = confetti.shapeFromText({ text: '❤️', scalar: 2 });
      }
    } catch (e) {
      heartShape = null;
    }

    const shapes = heartShape ? [heartShape] : ['circle'];
    const origin = customOrigin || { x: 0.5, y: 0.42 };

    const defaults = {
      spread: 100,
      ticks: 120,
      gravity: 0.55,
      decay: 0.93,
      startVelocity: 35,
      origin,
      shapes,
      colors: ['#ff1493', '#ff69b4', '#ff4d6d', '#e11d48', '#fb7185', '#ffd700']
    };

    confetti({
      ...defaults,
      particleCount: 50,
      scalar: 2.2
    });
    setTimeout(() => {
      confetti({
        ...defaults,
        particleCount: 35,
        startVelocity: 42,
        scalar: 2.6
      });
    }, 220);
  } else if (type === 'fireworks') {
    // Grand fireworks bursts
    const duration = 2.5 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1000 };

    function randomInRange(min, max) {
      return Math.random() * (max - min) + min;
    }

    const interval = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.4), y: Math.random() - 0.2 },
        colors: ['#fbbf24', '#f43f5e', '#38bdf8', '#a855f7', '#10b981']
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.6, 0.9), y: Math.random() - 0.2 },
        colors: ['#fbbf24', '#f43f5e', '#38bdf8', '#a855f7', '#10b981']
      });
    }, 250);
  } else if (type === 'sparkles') {
    // Gold and diamond star sparkles
    confetti({
      particleCount: 80,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#fbbf24', '#fef08a', '#ffffff', '#67e8f9'],
      shapes: ['star', 'circle'],
      scalar: 1.3
    });
  } else if (type === 'balloons') {
    // Cheerful celebratory multi-color burst
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.65 },
      colors: ['#ff0055', '#00e1d9', '#ffcc00', '#9900ff', '#00ff66'],
      scalar: 1.2
    });
  } else if (type === 'cherries') {
    // Signature sweet cherries & deep ruby red burst
    let cherryShape = null;
    try {
      if (typeof confetti.shapeFromText === 'function') {
        cherryShape = confetti.shapeFromText({ text: '🍒', scalar: 2.2 });
      }
    } catch (e) {
      cherryShape = null;
    }

    const shapes = cherryShape ? [cherryShape] : ['circle'];
    const origin = customOrigin || { x: 0.5, y: 0.55 };

    confetti({
      spread: 90,
      ticks: 110,
      gravity: 0.7,
      decay: 0.92,
      startVelocity: 38,
      origin,
      shapes,
      colors: ['#9a0002', '#d90429', '#ef233c', '#2b9348', '#ff758c', '#ffd166'],
      particleCount: 55,
      scalar: 2.2
    });
  }
};
