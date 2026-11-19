import React from 'react';

export const SteamProp = () => (
  <div className="absolute -top-12 left-1/2 -translate-x-1/2 pointer-events-none">
    <svg width="40" height="40" viewBox="0 0 40 40">
      <path
        d="M12 35 Q 16 25 12 18 Q 8 10 14 2"
        fill="none"
        stroke="#fffdf9"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.6"
        className="anim-steam-puff"
      />
      <path
        d="M26 35 Q 22 25 26 18 Q 30 10 24 2"
        fill="none"
        stroke="#fffdf9"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.5"
        style={{ animationDelay: '0.4s' }}
        className="anim-steam-puff"
      />
    </svg>
    <style>{`
      @keyframes steamPuff {
        0% { transform: translateY(0) scaleY(0.7); opacity: 0; }
        50% { opacity: 0.7; }
        100% { transform: translateY(-16px) scaleY(1.3); opacity: 0; }
      }
      .anim-steam-puff {
        animation: steamPuff 1.8s ease-out infinite;
      }
    `}</style>
  </div>
);

export const UmbrellaProp = ({ position = 'center' }) => (
  <div className="pointer-events-none drop-shadow-md">
    <svg width="120" height="90" viewBox="0 0 120 90">
      {/* Umbrella canopy */}
      <path
        d="M10 50 Q 60 -10 110 50 Q 85 45 60 48 Q 35 45 10 50 Z"
        fill="#9a0002"
        stroke="#f8c8ce"
        strokeWidth="2"
      />
      {/* Canopy inner ribs */}
      <path d="M60 10 L60 48" stroke="#f8c8ce" strokeWidth="1.5" />
      <path d="M60 10 Q 35 30 35 46" stroke="#f8c8ce" strokeWidth="1" fill="none" />
      <path d="M60 10 Q 85 30 85 46" stroke="#f8c8ce" strokeWidth="1" fill="none" />
      {/* Stick & hook handle */}
      <line x1="60" y1="48" x2="60" y2="82" stroke="#6e0d25" strokeWidth="3" />
      <path d="M60 82 Q 60 90 52 90" stroke="#6e0d25" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  </div>
);

export const SceneProps = ({ props = [] }) => {
  if (!props || props.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-15 overflow-hidden">
      {/* Steam overlays */}
      {props.includes('steam') && (
        <div className="absolute bottom-[28%] right-[22%]">
          <SteamProp />
        </div>
      )}

      {/* Umbrella placed in scene */}
      {props.includes('umbrella') && (
        <div className="absolute bottom-[35%] left-[45%] -translate-x-1/2">
          <UmbrellaProp />
        </div>
      )}
    </div>
  );
};
