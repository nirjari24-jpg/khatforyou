import React from 'react';

export const SceneWeather = ({ weather = 'none', reducedMotion = false }) => {
  if (weather === 'none') return null;

  if (weather === 'rain') {
    // Generate 32 falling raindrops with staggered delays and positions
    const drops = Array.from({ length: 32 }, (_, i) => ({
      id: i,
      left: `${(i * 3.1) % 100}%`,
      delay: `${(i * 0.12) % 1.5}s`,
      duration: `${0.65 + ((i % 5) * 0.1)}s`,
      height: `${18 + (i % 8) * 3}px`,
      opacity: 0.35 + ((i % 4) * 0.15)
    }));

    // Soft puddle ripples at the bottom
    const ripples = [
      { left: '20%', bottom: '15%', delay: '0.2s', size: '40px' },
      { left: '45%', bottom: '10%', delay: '0.7s', size: '55px' },
      { left: '72%', bottom: '18%', delay: '1.1s', size: '48px' },
      { left: '85%', bottom: '8%', delay: '0.4s', size: '36px' }
    ];

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {/* Soft cool rain tint */}
        <div className="absolute inset-0 bg-[#3b1220]/10 mix-blend-multiply" />

        {/* Raindrops */}
        {!reducedMotion &&
          drops.map((d) => (
            <div
              key={d.id}
              className="absolute top-0 w-[1.5px] bg-gradient-to-b from-transparent via-[#f8c8ce] to-[#fffdf9] rounded-full"
              style={{
                left: d.left,
                height: d.height,
                opacity: d.opacity,
                transform: 'rotate(12deg)',
                animation: `rainDropFall ${d.duration} linear infinite`,
                animationDelay: d.delay
              }}
            />
          ))}

        {/* Puddle Ripples */}
        {!reducedMotion &&
          ripples.map((r, idx) => (
            <div
              key={idx}
              className="absolute rounded-full border border-[#f8c8ce]/50"
              style={{
                left: r.left,
                bottom: r.bottom,
                width: r.size,
                height: `calc(${r.size} * 0.35)`,
                animation: `puddleRipple 1.8s ease-out infinite`,
                animationDelay: r.delay
              }}
            />
          ))}

        <style>{`
          @keyframes rainDropFall {
            0% { transform: translateY(-30px) rotate(12deg); opacity: 0; }
            30% { opacity: 0.7; }
            100% { transform: translateY(700px) rotate(12deg); opacity: 0.2; }
          }
          @keyframes puddleRipple {
            0% { transform: scale(0.2); opacity: 0.9; }
            100% { transform: scale(1.6); opacity: 0; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'snow') {
    const flakes = Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${(i * 3.5) % 100}%`,
      delay: `${(i * 0.2) % 3}s`,
      duration: `${3.5 + (i % 4)}s`,
      size: `${4 + (i % 5) * 2}px`
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          flakes.map((f) => (
            <div
              key={f.id}
              className="absolute -top-4 rounded-full bg-white/90 shadow-xs"
              style={{
                left: f.left,
                width: f.size,
                height: f.size,
                animation: `snowFall ${f.duration} ease-in-out infinite`,
                animationDelay: f.delay
              }}
            />
          ))}

        <style>{`
          @keyframes snowFall {
            0% { transform: translate(0, -10px); opacity: 0; }
            20% { opacity: 0.9; }
            50% { transform: translate(15px, 350px); }
            100% { transform: translate(-10px, 720px); opacity: 0.2; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'petals') {
    const petals = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      left: `${(i * 4.2) % 100}%`,
      delay: `${(i * 0.3) % 4}s`,
      duration: `${4 + (i % 3) * 1.5}s`,
      size: `${10 + (i % 4) * 3}px`
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          petals.map((p) => (
            <div
              key={p.id}
              className="absolute -top-6"
              style={{
                left: p.left,
                animation: `petalFall ${p.duration} ease-in-out infinite`,
                animationDelay: p.delay
              }}
            >
              <svg width={p.size} height={p.size} viewBox="0 0 20 20">
                <path
                  d="M10 0 C15 5, 20 12, 10 20 C0 12, 5 5, 10 0 Z"
                  fill="#fbcfe8"
                  opacity="0.85"
                  transform="rotate(25 10 10)"
                />
              </svg>
            </div>
          ))}

        <style>{`
          @keyframes petalFall {
            0% { transform: translate(0, -20px) rotate(0deg); opacity: 0; }
            20% { opacity: 0.9; }
            50% { transform: translate(25px, 320px) rotate(180deg); }
            100% { transform: translate(-20px, 720px) rotate(360deg); opacity: 0.2; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'sunset_glow') {
    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        <div className="absolute inset-0 bg-gradient-to-t from-[#f59e0b]/25 via-[#ec4899]/15 to-transparent mix-blend-color-burn" />
        <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-gradient-to-br from-[#fde68a]/30 to-transparent blur-3xl pointer-events-none" />
      </div>
    );
  }

  if (weather === 'autumn_leaves') {
    const leaves = Array.from({ length: 22 }, (_, i) => ({
      id: i,
      left: `${(i * 4.6) % 100}%`,
      delay: `${(i * 0.25) % 3.5}s`,
      duration: `${4 + (i % 4) * 1.2}s`,
      size: `${14 + (i % 3) * 4}px`,
      color: i % 3 === 0 ? '#ea580c' : i % 3 === 1 ? '#b45309' : '#dc2626'
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          leaves.map((l) => (
            <div
              key={l.id}
              className="absolute -top-6"
              style={{
                left: l.left,
                animation: `leafSwayFall ${l.duration} ease-in-out infinite`,
                animationDelay: l.delay
              }}
            >
              <svg width={l.size} height={l.size} viewBox="0 0 24 24">
                <path
                  d="M12 2 C16 7, 22 14, 12 22 C2 14, 8 7, 12 2 Z"
                  fill={l.color}
                  opacity="0.85"
                />
              </svg>
            </div>
          ))}
        <style>{`
          @keyframes leafSwayFall {
            0% { transform: translate(0, -20px) rotate(0deg); opacity: 0; }
            20% { opacity: 0.9; }
            50% { transform: translate(35px, 350px) rotate(160deg); }
            100% { transform: translate(-30px, 750px) rotate(320deg); opacity: 0.2; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'fireflies') {
    const flies = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      left: `${(i * 4.2) % 94 + 3}%`,
      top: `${(i * 3.8) % 80 + 10}%`,
      delay: `${(i * 0.2) % 2.5}s`,
      duration: `${2.8 + (i % 3)}s`,
      size: `${5 + (i % 3) * 2}px`
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          flies.map((f) => (
            <div
              key={f.id}
              className="absolute rounded-full bg-[#fef08a] shadow-[0_0_12px_#fef08a]"
              style={{
                left: f.left,
                top: f.top,
                width: f.size,
                height: f.size,
                animation: `fireflyGlow ${f.duration} ease-in-out infinite`,
                animationDelay: f.delay
              }}
            />
          ))}
        <style>{`
          @keyframes fireflyGlow {
            0%, 100% { transform: translate(0, 0) scale(0.6); opacity: 0.2; }
            50% { transform: translate(12px, -18px) scale(1.4); opacity: 0.95; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'starlight') {
    const stars = Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: `${(i * 3.3) % 96 + 2}%`,
      top: `${(i * 2.7) % 65 + 3}%`,
      delay: `${(i * 0.15) % 2}s`,
      duration: `${1.8 + (i % 4) * 0.5}s`,
      size: `${3 + (i % 3) * 2}px`
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        <div className="absolute inset-0 bg-[#1e1b4b]/15 mix-blend-color-burn" />
        {!reducedMotion &&
          stars.map((s) => (
            <div
              key={s.id}
              className="absolute rounded-full bg-white shadow-[0_0_8px_#ffffff]"
              style={{
                left: s.left,
                top: s.top,
                width: s.size,
                height: s.size,
                animation: `starTwinkle ${s.duration} ease-in-out infinite`,
                animationDelay: s.delay
              }}
            />
          ))}
        <style>{`
          @keyframes starTwinkle {
            0%, 100% { transform: scale(0.4); opacity: 0.2; }
            50% { transform: scale(1.3); opacity: 1; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'bokeh_lights') {
    const bokehs = Array.from({ length: 18 }, (_, i) => ({
      id: i,
      left: `${(i * 5.5) % 92 + 4}%`,
      top: `${(i * 5) % 85 + 5}%`,
      delay: `${(i * 0.3) % 3}s`,
      duration: `${3.5 + (i % 3)}s`,
      size: `${22 + (i % 4) * 12}px`,
      color: i % 3 === 0 ? 'rgba(254, 240, 138, 0.45)' : i % 3 === 1 ? 'rgba(244, 114, 182, 0.35)' : 'rgba(253, 186, 116, 0.4)'
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          bokehs.map((b) => (
            <div
              key={b.id}
              className="absolute rounded-full blur-[3px]"
              style={{
                left: b.left,
                top: b.top,
                width: b.size,
                height: b.size,
                backgroundColor: b.color,
                animation: `bokehFloat ${b.duration} ease-in-out infinite`,
                animationDelay: b.delay
              }}
            />
          ))}
        <style>{`
          @keyframes bokehFloat {
            0%, 100% { transform: translateY(0px) scale(0.85); opacity: 0.3; }
            50% { transform: translateY(-16px) scale(1.15); opacity: 0.8; }
          }
        `}</style>
      </div>
    );
  }

  if (weather === 'fog_mist') {
    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        <div className="absolute inset-0 bg-gradient-to-t from-white/35 via-white/15 to-transparent backdrop-blur-[0.5px]" />
        <div className="absolute bottom-0 w-[200%] h-48 bg-gradient-to-r from-white/20 via-white/40 to-white/20 animate-pulse blur-xl" />
      </div>
    );
  }

  if (weather === 'candle_glow') {
    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        <div className="absolute inset-0 bg-[#f59e0b]/15 mix-blend-color-burn" />
        <div className="absolute inset-0 shadow-[inset_0_0_120px_rgba(217,119,6,0.35)]" />
      </div>
    );
  }

  if (weather === 'heart_sparkles') {
    const hearts = Array.from({ length: 16 }, (_, i) => ({
      id: i,
      left: `${(i * 6.2) % 92 + 4}%`,
      delay: `${(i * 0.35) % 3}s`,
      duration: `${3.8 + (i % 3)}s`,
      size: `${14 + (i % 3) * 5}px`
    }));

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-20">
        {!reducedMotion &&
          hearts.map((h) => (
            <div
              key={h.id}
              className="absolute -bottom-6 text-pink-400 drop-shadow-sm flex items-center justify-center"
              style={{
                left: h.left,
                width: h.size,
                height: h.size,
                animation: `heartFloatUp ${h.duration} ease-in-out infinite`,
                animationDelay: h.delay
              }}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
          ))}
        <style>{`
          @keyframes heartFloatUp {
            0% { transform: translateY(0) scale(0.6); opacity: 0; }
            20% { opacity: 0.85; }
            80% { opacity: 0.85; }
            100% { transform: translateY(-700px) scale(1.2); opacity: 0; }
          }
        `}</style>
      </div>
    );
  }

  return null;
};
