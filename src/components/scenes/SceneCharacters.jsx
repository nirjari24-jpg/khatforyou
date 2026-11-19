import React from 'react';

// Character figure using exact character sprites from user's illustrations
export const CharacterFigure = ({
  role = 'casual_01',
  position = 'left',
  reducedMotion = false,
  scale = 1,
  flip = undefined,
  stepTilt = 0,
  stepBounce = 0
}) => {
  // Graceful fallback for legacy IDs
  const cleanRole = role === 'person_a' ? 'casual_01' : (role === 'person_b' ? 'casual_04' : role);
  const isFlipped = flip !== undefined ? Boolean(flip) : position === 'right';
  const imgSrc = `/characters/${cleanRole}.png`;

  const isPair = cleanRole.startsWith('couple_') || cleanRole.startsWith('kids_');
  const numericScale = typeof scale === 'number' && !isNaN(scale) ? scale : 1;

  return (
    <div
      className="relative inline-flex flex-col items-center origin-bottom transition-transform duration-75"
      style={{
        transform: `scale(${numericScale}) translateY(-${stepBounce}px) rotate(${stepTilt}deg)`
      }}
    >
      {/* Animated Character Sprite with gentle idle breathing */}
      <div
        className={`relative transition-transform duration-300 origin-bottom ${
          !reducedMotion && stepBounce === 0 ? 'anim-char-breathe' : ''
        }`}
        style={{
          transform: isFlipped ? 'scaleX(-1)' : 'scaleX(1)'
        }}
      >
        <img
          src={imgSrc}
          alt={cleanRole}
          className={`${
            cleanRole.startsWith('kids_') ? 'h-36 sm:h-44 md:h-50' : 'h-44 sm:h-52 md:h-60'
          } w-auto object-contain select-none pointer-events-none drop-shadow-md`}
          onError={(e) => {
            e.currentTarget.src = '/characters/casual_01.png';
          }}
        />
      </div>

      {/* Soft ground contact shadow */}
      <div
        className={`${
          isPair ? 'w-24 sm:w-28 h-3.5' : 'w-16 sm:w-20 h-3'
        } bg-[#2d0c18]/20 rounded-full blur-[2px] -mt-2 pointer-events-none`}
        style={{
          transform: `scale(${Math.max(0.7, 1 - stepBounce * 0.03)})`,
          opacity: Math.max(0.3, 1 - stepBounce * 0.05)
        }}
      />
    </div>
  );
};

// Character Speech Bubble & Dialogue Cloud Component
export const CharacterSpeechBubble = ({
  speechBubble = {},
  isFlipped = false,
  isPlaying = false,
  sceneLocalTime = 0,
  charIndex = 0,
  interactive = false,
  onEdit = null
}) => {
  if (!speechBubble || speechBubble.enabled === false) return null;

  const bubbleText = speechBubble.text || '';
  if (!bubbleText && !interactive) return null;

  const bubbleDelay = typeof speechBubble.delay === 'number' ? speechBubble.delay : 0.8;
  const isVisible = !isPlaying || sceneLocalTime >= bubbleDelay;

  // Typewriter text effect during playback
  const renderText = () => {
    if (!isPlaying) return bubbleText || 'Click to write dialogue...';
    const elapsed = sceneLocalTime - bubbleDelay;
    const duration = speechBubble.duration || 1.6;
    const progress = Math.min(1, Math.max(0, elapsed / Math.max(0.1, duration)));
    const charCount = Math.floor(progress * bubbleText.length);
    return bubbleText.substring(0, charCount);
  };

  const bubbleType = speechBubble.type || 'speech';

  return (
    <div
      onClick={(e) => {
        if (interactive && onEdit) {
          e.stopPropagation();
          onEdit(charIndex);
        }
      }}
      className={`absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 z-25 transition-all duration-300 pointer-events-auto ${
        isVisible ? 'opacity-100 scale-100 anim-bubble-float' : 'opacity-0 scale-75 pointer-events-none'
      } ${interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : 'pointer-events-none'}`}
      style={{
        maxWidth: '210px',
        minWidth: '60px',
        width: 'max-content'
      }}
      title={interactive ? 'Click to edit character dialogue' : undefined}
    >
      {/* Bubble Shell */}
      <div
        className={`relative px-3 py-1.5 rounded-2xl shadow-md text-center backdrop-blur-md select-none border-2 transition-all ${
          bubbleType === 'thought'
            ? 'bg-[#fffdf9] border-[#6e0d25] rounded-3xl'
            : bubbleType === 'heart'
            ? 'bg-[#fdeaea] border-[#e11d48] text-[#9a0002]'
            : bubbleType === 'whisper'
            ? 'bg-[#fffdf9] border-dashed border-[#883144] italic'
            : 'bg-[#fffdf9] border-[#6e0d25]'
        }`}
      >
        {/* Decorative Badge if Heart Type */}
        {bubbleType === 'heart' && (
          <span className="absolute -top-2.5 -right-2 text-xs select-none">💖</span>
        )}

        <p className="font-handwritten text-xs sm:text-sm text-[#4a0717] leading-snug whitespace-pre-wrap font-bold">
          {renderText()}
        </p>

        {/* Tail pointing toward character's mouth */}
        {bubbleType === 'thought' ? (
          <div className="absolute left-1/2 -bottom-3 -translate-x-1/2 flex flex-col items-center space-y-0.5">
            <div className="w-2 h-2 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
          </div>
        ) : (
          <div
            className={`absolute -bottom-1.5 ${isFlipped ? 'right-4' : 'left-4'} w-3 h-3 rotate-45 border-r-2 border-b-2`}
            style={{
              backgroundColor: bubbleType === 'heart' ? '#fdeaea' : '#fffdf9',
              borderColor: bubbleType === 'heart' ? '#e11d48' : bubbleType === 'whisper' ? '#883144' : '#6e0d25'
            }}
          />
        )}
      </div>
    </div>
  );
};

export const SceneCharacters = ({
  characters = [],
  reducedMotion = false,
  interactive = false,
  selectedCharIndex = null,
  onSelectCharacter = null,
  onCharDragStart = null,
  onCharResizeStart = null,
  isPlaying = false,
  sceneLocalTime = 0,
  onOpenCharDrawer = null
}) => {
  if (!characters || characters.length === 0) return null;

  // Resolve coordinate percentage for horizontal position and ground elevation
  const getCharCoordinates = (char, idx, total) => {
    let x;
    if (typeof char.x === 'number') {
      x = char.x;
    } else {
      switch (char.position) {
        case 'left':
          x = 26;
          break;
        case 'right':
          x = 66;
          break;
        case 'center':
        default:
          x = total === 1 ? 50 : (idx === 0 ? 36 : 64);
          break;
      }
    }

    const bottom = typeof char.bottom === 'number'
      ? char.bottom
      : (typeof char.y === 'number' ? char.y : 14);

    return { x, bottom };
  };

  return (
    <div className={`absolute inset-0 z-18 overflow-hidden select-none ${interactive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      {characters.map((char, idx) => {
        const { x: targetX, bottom } = getCharCoordinates(char, idx, characters.length);
        const isSelected = interactive && selectedCharIndex === idx;

        // Entrance animation calculations during playback
        let currentX = targetX;
        let opacity = 1;
        let stepBounce = 0;
        let stepTilt = 0;
        let scaleMultiplier = 1;
        let showSpotlight = false;

        const entranceType = char.entrance || 'walkIn';
        const entranceDelay = typeof char.entranceDelay === 'number' ? char.entranceDelay : (idx * 0.35);
        const entranceDuration = 1.3;

        if (isPlaying && !reducedMotion && entranceType !== 'none' && entranceType !== 'idle') {
          const timeSince = sceneLocalTime - entranceDelay;

          if (timeSince < 0) {
            opacity = 0;
          } else if (timeSince < entranceDuration) {
            const p = Math.min(1, Math.max(0, timeSince / entranceDuration));
            // Cubic ease out
            const t = 1 - Math.pow(1 - p, 3);

            if (entranceType === 'walkIn') {
              const startX = targetX <= 50 ? -28 : 128;
              currentX = startX + (targetX - startX) * t;
              stepBounce = Math.sin(p * Math.PI * 6) * 6;
              stepTilt = Math.sin(p * Math.PI * 6) * (targetX <= 50 ? 3.5 : -3.5);
              opacity = Math.min(1, p * 3);
            } else if (entranceType === 'hopIn') {
              const startX = targetX <= 50 ? -22 : 122;
              currentX = startX + (targetX - startX) * t;
              stepBounce = Math.abs(Math.sin(p * Math.PI * 3.5)) * 14;
              stepTilt = Math.sin(p * Math.PI * 3.5) * 2;
              opacity = Math.min(1, p * 3);
            } else if (entranceType === 'fadeIn') {
              opacity = t;
              scaleMultiplier = 0.88 + 0.12 * t;
            } else if (entranceType === 'spotlight') {
              showSpotlight = true;
              opacity = t;
              scaleMultiplier = 0.92 + 0.08 * t;
            }
          }
        }

        const effectiveScale = (char.scale || 1) * scaleMultiplier;

        return (
          <div
            key={char.id || char.role || idx}
            className={`absolute transition-all duration-75 ${
              interactive
                ? 'cursor-grab active:cursor-grabbing pointer-events-auto group/char touch-none'
                : 'pointer-events-none'
            }`}
            style={{
              left: `${currentX}%`,
              bottom: `${bottom}%`,
              transform: 'translateX(-50%)',
              opacity,
              pointerEvents: opacity === 0 ? 'none' : undefined
            }}
            onMouseDown={(e) => {
              if (interactive && onCharDragStart) {
                e.stopPropagation();
                onCharDragStart(e, idx, char, targetX, bottom);
              }
            }}
            onTouchStart={(e) => {
              if (interactive && onCharDragStart) {
                e.stopPropagation();
                onCharDragStart(e, idx, char, targetX, bottom);
              }
            }}
            onClick={(e) => {
              if (interactive && onSelectCharacter) {
                e.stopPropagation();
                onSelectCharacter(idx);
              }
            }}
          >
            {/* Romantic Spotlight Beam if entrance type is spotlight */}
            {showSpotlight && (
              <div className="absolute -top-64 left-1/2 -translate-x-1/2 w-48 h-80 bg-gradient-to-b from-amber-100/40 via-amber-200/20 to-transparent blur-md pointer-events-none rounded-b-full animate-fadeIn" />
            )}

            {/* Cute Selection / Hover Ring */}
            {interactive && (
              <div
                className={`absolute inset-0 -m-2 rounded-2xl transition-all pointer-events-none ${
                  isSelected
                    ? 'ring-2 ring-[#9a0002] ring-offset-2 ring-offset-transparent bg-[#9a0002]/10 shadow-md'
                    : 'group-hover/char:ring-1.5 group-hover/char:ring-[#c81e3b]/60 group-hover/char:bg-[#9a0002]/5'
                }`}
              />
            )}

            {/* Character Info & Scale Badge (shown when selected) */}
            {interactive && isSelected && (
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 pointer-events-none flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#6e0d25] text-white text-[9px] font-bold shadow-md whitespace-nowrap z-30 animate-fadeIn border border-[#f8c8ce]/30">
                <span>Char {idx + 1}</span>
                <span className="text-[#f8c8ce] font-mono">{Math.round((char.scale || 1) * 100)}%</span>
                <span className="opacity-70 font-mono">({targetX}%, {bottom}%)</span>
              </div>
            )}

            {/* Direct Corner Resize Handles for Canvas Scaling */}
            {interactive && isSelected && (
              <>
                <div
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    if (onCharResizeStart) onCharResizeStart(e, idx, char, char.scale || 1);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (onCharResizeStart) onCharResizeStart(e, idx, char, char.scale || 1);
                  }}
                  className="absolute -top-3 -right-3 w-5 h-5 bg-[#fffdf9] border-2 border-[#9a0002] rounded-full shadow-lg cursor-nesw-resize hover:scale-125 active:scale-110 flex items-center justify-center transition-transform z-35 pointer-events-auto"
                  title="Drag to resize character"
                >
                  <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                </div>
                <div
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    if (onCharResizeStart) onCharResizeStart(e, idx, char, char.scale || 1);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (onCharResizeStart) onCharResizeStart(e, idx, char, char.scale || 1);
                  }}
                  className="absolute -top-3 -left-3 w-5 h-5 bg-[#fffdf9] border-2 border-[#9a0002] rounded-full shadow-lg cursor-nwse-resize hover:scale-125 active:scale-110 flex items-center justify-center transition-transform z-35 pointer-events-auto"
                  title="Drag to resize character"
                >
                  <div className="w-1.5 h-1.5 bg-[#9a0002] rounded-full" />
                </div>
              </>
            )}

            {/* Storybook Dialogue Speech Bubble or +Add Dialogue Prompt */}
            {char.speechBubble && char.speechBubble.enabled !== false && char.speechBubble.text ? (
              <CharacterSpeechBubble
                speechBubble={char.speechBubble}
                isFlipped={char.flip}
                isPlaying={isPlaying}
                sceneLocalTime={sceneLocalTime}
                charIndex={idx}
                interactive={interactive}
                onEdit={(cIdx) => onOpenCharDrawer && onOpenCharDrawer(typeof cIdx === 'number' ? cIdx : idx)}
              />
            ) : (
              interactive && isSelected && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onOpenCharDrawer) onOpenCharDrawer(idx);
                  }}
                  className="absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 z-25 cursor-pointer hover:scale-105 active:scale-95 transition-transform animate-fadeIn pointer-events-auto"
                  title="Click to write speech bubble dialogue for this character"
                >
                  <div className="px-3 py-1 rounded-full bg-[#fdeaea] border-2 border-dashed border-[#9a0002] text-[#9a0002] font-handwritten text-xs font-bold shadow-md flex items-center space-x-1 whitespace-nowrap">
                    <span>💬 + Add Dialogue</span>
                  </div>
                  <div className="w-2.5 h-2.5 rotate-45 border-r-2 border-b-2 border-dashed border-[#9a0002] bg-[#fdeaea] mx-auto -mt-1.5" />
                </div>
              )
            )}

            {/* The Character Figure Sprite */}
            <CharacterFigure
              role={char.role}
              position={char.position || (idx === 0 ? 'left' : 'right')}
              reducedMotion={reducedMotion}
              scale={effectiveScale}
              flip={char.flip}
              stepTilt={stepTilt}
              stepBounce={stepBounce}
            />
          </div>
        );
      })}

      <style>{`
        @keyframes charBreathe {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-3px) scale(1.01, 1.015); }
        }
        .anim-char-breathe {
          animation: charBreathe 3.5s ease-in-out infinite;
        }
        @keyframes bubbleFloat {
          0%, 100% { transform: translate(-50%, 0) translateY(0px); }
          50% { transform: translate(-50%, 0) translateY(-3px); }
        }
        .anim-bubble-float {
          animation: bubbleFloat 3.2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};
