import React from 'react';

export const StreetCoffeeStallBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';

  const skyGradient = isNight
    ? 'linear-gradient(180deg, #1f0b18 0%, #3d1428 60%, #4a1c30 100%)'
    : isGolden
    ? 'linear-gradient(180deg, #fbcfe8 0%, #fed7aa 60%, #fef3c7 100%)'
    : 'linear-gradient(180deg, #fdf2f4 0%, #fae1e5 60%, #fce7eb 100%)';

  const groundColor = isNight ? '#24101a' : '#eeddd5';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: skyGradient }}>
      <svg
        viewBox="0 0 600 800"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNight ? "#2d1322" : "#f5e6de"} />
            <stop offset="100%" stopColor={isNight ? "#1c0a15" : "#e5cfc5"} />
          </linearGradient>
          <linearGradient id="stallRoof" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a0002" />
            <stop offset="25%" stopColor="#fffdf9" />
            <stop offset="50%" stopColor="#9a0002" />
            <stop offset="75%" stopColor="#fffdf9" />
            <stop offset="100%" stopColor="#9a0002" />
          </linearGradient>
          <filter id="lampGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="15" />
          </filter>
        </defs>

        {/* Distant European Architecture Silhouettes */}
        <path
          d="M0 450 L40 430 L80 430 L110 380 L140 380 L180 450 L240 420 L290 420 L330 360 L380 440 L450 410 L500 410 L550 450 L600 450 L600 650 L0 650 Z"
          fill={isNight ? "#250c1b" : "#ecd8d0"}
          opacity="0.85"
        />

        {/* Windows in background buildings */}
        <g fill={isNight ? "#fef08a" : "#fffdf9"} opacity={isNight ? "0.6" : "0.7"}>
          <rect x="50" y="440" width="18" height="28" rx="3" />
          <rect x="130" y="400" width="20" height="30" rx="3" />
          <rect x="255" y="435" width="22" height="32" rx="3" />
          <rect x="465" y="425" width="18" height="26" rx="3" />
          <rect x="515" y="425" width="18" height="26" rx="3" />
        </g>

        {/* Warm String Lights Across Street */}
        <path
          d="M-20 280 Q 150 330 300 290 Q 450 330 620 280"
          fill="none"
          stroke={isNight ? "#4a1c30" : "#d8b4b8"}
          strokeWidth="1.5"
        />
        {[50, 110, 180, 250, 320, 390, 460, 530].map((cx, i) => {
          const cy = 280 + Math.sin((cx / 600) * Math.PI) * 28;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="5" fill="#fef08a" />
              <circle cx={cx} cy={cy} r="12" fill="#fef08a" opacity="0.3" filter="url(#lampGlow)" />
            </g>
          );
        })}

        {/* Street Ground / Cobblestone Pavement */}
        <rect x="0" y="580" width="600" height="220" fill={groundColor} />
        {/* Curving sidewalk line */}
        <path
          d="M0 620 Q 300 600 600 615"
          stroke={isNight ? "#4a1c30" : "#d5c0b6"}
          strokeWidth="6"
          fill="none"
        />
        {/* Puddle Reflections */}
        <ellipse cx="140" cy="680" rx="65" ry="14" fill={isNight ? "#3d1428" : "#fce7eb"} opacity="0.75" />
        <ellipse cx="440" cy="710" rx="85" ry="18" fill={isNight ? "#3d1428" : "#fce7eb"} opacity="0.75" />

        {/* Vintage Street Lamp (Left) */}
        <g transform="translate(45, 340)">
          <path d="M12 0 L18 0 L16 260 L10 260 Z" fill={isNight ? "#12050e" : "#5c1b2d"} />
          <path d="M5 260 L25 260 L20 280 L8 280 Z" fill={isNight ? "#12050e" : "#5c1b2d"} />
          <path d="M0 20 Q 15 -10 30 20 Z" fill={isNight ? "#12050e" : "#5c1b2d"} />
          {/* Lantern Glass */}
          <polygon points="5,20 25,20 20,60 10,60" fill="#fef08a" opacity="0.9" />
          <circle cx="15" cy="40" r="30" fill="#fef08a" opacity="0.35" filter="url(#lampGlow)" />
        </g>

        {/* Cute Coffee Stall Cart (Right Side) */}
        <g transform="translate(360, 430)">
          {/* Striped Awning */}
          <path d="M-10 40 L190 40 L170 0 L10 0 Z" fill="url(#stallRoof)" />
          {/* Scalloped Awning trim */}
          <path
            d="M-10 40 Q 5 52 20 40 Q 35 52 50 40 Q 65 52 80 40 Q 95 52 110 40 Q 125 52 140 40 Q 155 52 170 40 Q 185 52 190 40"
            fill="#9a0002"
          />

          {/* Wooden Counter Body */}
          <rect x="15" y="40" width="150" height="150" rx="8" fill={isNight ? "#381720" : "#853b49"} />
          <rect x="25" y="55" width="130" height="120" rx="6" fill={isNight ? "#2b0f17" : "#6e2936"} />

          {/* Chalkboard Sign on Stall */}
          <rect x="40" y="70" width="100" height="65" rx="4" fill="#2d161d" stroke="#f8c8ce" strokeWidth="2" />
          <text x="90" y="95" fill="#fdeaea" fontSize="13" fontFamily="serif" textAnchor="middle" fontWeight="bold">
            CAFE KHAT
          </text>
          <text x="90" y="115" fill="#f8c8ce" fontSize="9" fontFamily="cursive" textAnchor="middle">
            Fresh Brew & Cherries
          </text>

          {/* Coffee Machines & Mugs on Counter */}
          <rect x="30" y="30" width="22" height="25" rx="2" fill="#d1d5db" />
          <rect x="60" y="34" width="10" height="14" rx="2" fill="#fffdf9" />
          <rect x="75" y="34" width="10" height="14" rx="2" fill="#f8c8ce" />

          {/* Cute Wooden Wheels */}
          <circle cx="35" cy="190" r="18" fill="#4a1520" stroke="#f8c8ce" strokeWidth="3" />
          <circle cx="145" cy="190" r="18" fill="#4a1520" stroke="#f8c8ce" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
};

export const CafeInteriorBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  const wallBg = isNight ? '#2a0e1b' : '#fcf5ed';
  const paneColor = isNight ? '#1a0811' : '#ecd4c8';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: wallBg }}>
      <svg
        viewBox="0 0 600 800"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <pattern id="ginghamCafe" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#fdf2f4" />
            <rect width="12" height="24" fill="#f8b4c0" opacity="0.3" />
            <rect width="24" height="12" fill="#f8b4c0" opacity="0.3" />
          </pattern>
          <filter id="warmCafeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="20" />
          </filter>
        </defs>

        {/* Upper Wall Pattern */}
        <rect x="0" y="0" width="600" height="480" fill="url(#ginghamCafe)" opacity="0.5" />

        {/* Lower Wood Wainscoting */}
        <rect x="0" y="480" width="600" height="320" fill={isNight ? "#351221" : "#803342"} />
        <line x1="0" y1="480" x2="600" y2="480" stroke="#f8c8ce" strokeWidth="6" />
        {[0, 100, 200, 300, 400, 500, 600].map((x, idx) => (
          <line key={idx} x1={x} y1="480" x2={x} y2="800" stroke={isNight ? "#240a15" : "#682532"} strokeWidth="2" />
        ))}

        {/* Large Arched Cafe Window (Center-Left) */}
        <g transform="translate(60, 100)">
          <path
            d="M0 160 L0 320 L240 320 L240 160 A 120 120 0 0 0 0 160 Z"
            fill={isNight ? "#14050e" : "#fdeaea"}
            stroke={paneColor}
            strokeWidth="12"
          />
          {/* Outside street view preview */}
          <circle cx="120" cy="180" r="35" fill={isNight ? "#fef08a" : "#fbbf24"} opacity={isNight ? 0.3 : 0.4} />
          {/* Window mullions */}
          <line x1="120" y1="40" x2="120" y2="320" stroke={paneColor} strokeWidth="6" />
          <line x1="0" y1="200" x2="240" y2="200" stroke={paneColor} strokeWidth="6" />

          {/* Cute pink ruffled curtains */}
          <path d="M-6 40 Q 25 180 5 320" stroke="#9a0002" strokeWidth="18" fill="none" opacity="0.8" />
          <path d="M246 40 Q 215 180 235 320" stroke="#9a0002" strokeWidth="18" fill="none" opacity="0.8" />
        </g>

        {/* Warm Pendant Lamp from Ceiling */}
        <g transform="translate(420, 0)">
          <line x1="0" y1="0" x2="0" y2="180" stroke="#6e0d25" strokeWidth="3" />
          {/* Glass Shade */}
          <path d="M-30 210 L30 210 L15 180 L-15 180 Z" fill="#9a0002" />
          <ellipse cx="0" cy="210" rx="30" ry="8" fill="#fef08a" />
          <circle cx="0" cy="225" r="45" fill="#fef08a" opacity="0.35" filter="url(#warmCafeGlow)" />
        </g>

        {/* Cafe Shelf with Mugs & Jars */}
        <g transform="translate(360, 260)">
          <rect x="0" y="0" width="180" height="12" rx="3" fill="#6e0d25" />
          {/* Ceramic mugs */}
          <rect x="20" y="-22" width="18" height="20" rx="3" fill="#fffdf9" />
          <rect x="50" y="-22" width="18" height="20" rx="3" fill="#f8c8ce" />
          <rect x="80" y="-26" width="22" height="24" rx="4" fill="#fdeaea" />
          <circle cx="130" cy="-14" r="14" fill="#fef08a" opacity="0.5" />
        </g>

        {/* Round Cafe Table (Foreground Center) */}
        <g transform="translate(300, 600)">
          {/* Table stand */}
          <rect x="-8" y="0" width="16" height="140" fill={isNight ? "#240a15" : "#4a121d"} />
          <path d="M-45 140 L45 140 L35 125 L-35 125 Z" fill={isNight ? "#240a15" : "#4a121d"} />
          {/* Table top with gingham draping */}
          <ellipse cx="0" cy="0" rx="140" ry="32" fill="#fffdf9" stroke="#ebdcd0" strokeWidth="4" />
          <path d="M-130 0 Q 0 35 130 0 L110 35 Q 0 65 -110 35 Z" fill="#fdeaea" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
};

export const ParkBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';

  const skyBg = isNight
    ? 'linear-gradient(180deg, #18091a 0%, #301026 60%, #451733 100%)'
    : isGolden
    ? 'linear-gradient(180deg, #ffd1d8 0%, #fed7aa 60%, #fef3c7 100%)'
    : 'linear-gradient(180deg, #e0f2fe 0%, #fce7eb 60%, #fffdf9 100%)';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: skyBg }}>
      <svg
        viewBox="0 0 600 800"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNight ? "#25121e" : "#e0eed6"} />
            <stop offset="100%" stopColor={isNight ? "#190813" : "#c4dcaf"} />
          </linearGradient>
          <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isNight ? "#2e1524" : "#a3cc85"} />
            <stop offset="100%" stopColor={isNight ? "#1c0b16" : "#89b569"} />
          </linearGradient>
        </defs>

        {/* Distant mountains / rolling hills */}
        <path d="M0 480 Q 200 420 400 460 Q 520 440 600 470 L600 800 L0 800 Z" fill="url(#hill1)" />
        <path d="M0 560 Q 250 510 600 550 L600 800 L0 800 Z" fill="url(#hill2)" />

        {/* Gorgeous Blossom Cherry Tree (Right Side) */}
        <g transform="translate(430, 240)">
          {/* Trunk */}
          <path
            d="M30 350 Q 15 220 50 140 Q 60 80 40 10 Q 55 70 70 120 Q 95 240 70 350 Z"
            fill={isNight ? "#210915" : "#59232d"}
          />
          {/* Branches */}
          <path d="M50 140 Q 0 100 -50 70" stroke={isNight ? "#210915" : "#59232d"} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M60 110 Q 120 70 170 80" stroke={isNight ? "#210915" : "#59232d"} strokeWidth="8" strokeLinecap="round" fill="none" />

          {/* Fluffy Blossom Foliage Clouds */}
          <g fill={isNight ? "#5c1e3a" : "#fbcfe8"} opacity="0.9">
            <circle cx="20" cy="-20" r="75" />
            <circle cx="-50" cy="40" r="65" />
            <circle cx="85" cy="30" r="70" />
            <circle cx="-15" cy="65" r="55" />
            <circle cx="45" cy="75" r="60" />
            <circle cx="130" cy="70" r="50" />
          </g>
          {/* Inner Highlight Blossoms */}
          <g fill="#fffdf9" opacity="0.45">
            <circle cx="15" cy="-25" r="45" />
            <circle cx="-40" cy="35" r="38" />
            <circle cx="75" cy="25" r="40" />
          </g>
        </g>

        {/* Vintage Park Bench (Center-Left) */}
        <g transform="translate(130, 560)">
          {/* Iron Bench legs */}
          <path d="M15 65 L5 110 L25 110" stroke={isNight ? "#12050e" : "#3b0914"} strokeWidth="5" fill="none" />
          <path d="M145 65 L135 110 L155 110" stroke={isNight ? "#12050e" : "#3b0914"} strokeWidth="5" fill="none" />
          {/* Wood Slats (Seat) */}
          <rect x="0" y="55" width="160" height="9" rx="3" fill="#8f4350" />
          <rect x="0" y="67" width="160" height="9" rx="3" fill="#783440" />
          {/* Wood Slats (Backrest) */}
          <rect x="10" y="15" width="140" height="8" rx="2" fill="#8f4350" />
          <rect x="10" y="27" width="140" height="8" rx="2" fill="#783440" />
          <rect x="10" y="39" width="140" height="8" rx="2" fill="#6e2b36" />
        </g>

        {/* Cute Flower Patches on Ground */}
        {[70, 110, 240, 310, 370].map((fx, i) => (
          <g key={i} transform={`translate(${fx}, ${670 + (i % 3) * 15})`}>
            <circle cx="0" cy="0" r="4" fill="#fb7185" />
            <circle cx="-3" cy="-3" r="3" fill="#fed7aa" />
            <circle cx="3" cy="-3" r="3" fill="#fed7aa" />
            <circle cx="0" cy="0" r="2" fill="#fff" />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const CanteenBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  const bg = isNight ? '#250f1c' : '#fef8f2';
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: bg }}>
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        {/* Distant College Architecture Domes in Background */}
        <g opacity={isNight ? 0.35 : 0.6}>
          <path d="M40 380 Q 90 260 140 380 Z" fill={isNight ? "#3b162c" : "#ecd3c7"} />
          <path d="M150 400 Q 220 230 290 400 Z" fill={isNight ? "#451a34" : "#e5c5b7"} />
          <path d="M300 390 Q 360 250 420 390 Z" fill={isNight ? "#3b162c" : "#ecd3c7"} />
          <path d="M430 410 Q 500 240 570 410 Z" fill={isNight ? "#451a34" : "#e5c5b7"} />
          <rect x="0" y="380" width="600" height="180" fill={isNight ? "#311224" : "#eed8ce"} />
        </g>
        {/* Arched Windows & Pillars */}
        {[80, 200, 320, 440, 560].map((x, i) => (
          <g key={i}>
            <rect x={x - 8} y="340" width="16" height="220" fill={isNight ? "#240b19" : "#dfc1b3"} />
            <path d={`M${x - 40} 380 Q ${x} 320 ${x + 40} 380`} stroke={isNight ? "#240b19" : "#dfc1b3"} strokeWidth="8" fill="none" />
          </g>
        ))}
        {/* Canteen Floor */}
        <rect x="0" y="550" width="600" height="250" fill={isNight ? "#1e0915" : "#e8d2c6"} />
        {/* Round Benches & Tables */}
        <g transform="translate(180, 640)">
          <ellipse cx="0" cy="0" rx="100" ry="24" fill={isNight ? "#3a1428" : "#9a0002"} opacity="0.8" />
          <ellipse cx="0" cy="-6" rx="94" ry="20" fill="#fffdf9" stroke="#ebdcd0" strokeWidth="3" />
          <circle cx="-30" cy="-6" r="10" fill="#f8c8ce" />
          <circle cx="25" cy="-6" r="10" fill="#fed7aa" />
        </g>
        <g transform="translate(450, 670)">
          <ellipse cx="0" cy="0" rx="90" ry="22" fill={isNight ? "#3a1428" : "#6e0d25"} opacity="0.8" />
          <ellipse cx="0" cy="-5" rx="84" ry="18" fill="#fffdf9" stroke="#ebdcd0" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
};

export const LibraryBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: isNight ? '#1f0d19' : '#faf0e6' }}>
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        {/* Tall Wooden Bookshelves */}
        <rect x="20" y="40" width="160" height="520" rx="8" fill="#5c2432" stroke="#3d1420" strokeWidth="4" />
        <rect x="420" y="40" width="160" height="520" rx="8" fill="#5c2432" stroke="#3d1420" strokeWidth="4" />
        {/* Books on Shelves */}
        {[80, 160, 240, 320, 400, 480].map((y, sIdx) => (
          <g key={sIdx}>
            <rect x="24" y={y} width="152" height="8" fill="#3d1420" />
            <rect x="424" y={y} width="152" height="8" fill="#3d1420" />
            {[0, 15, 30, 48, 65, 85, 105, 125].map((bx, bIdx) => (
              <rect key={bIdx} x={30 + bx} y={y - 32} width="12" height="32" rx="2" fill={['#9a0002', '#d97706', '#15803d', '#1e40af', '#6b21a8'][bIdx % 5]} />
            ))}
            {[0, 15, 30, 48, 65, 85, 105, 125].map((bx, bIdx) => (
              <rect key={bIdx} x={430 + bx} y={y - 32} width="12" height="32" rx="2" fill={['#b45309', '#9a0002', '#047857', '#4338ca', '#be185d'][bIdx % 5]} />
            ))}
          </g>
        ))}
        {/* Arched Window Center */}
        <path d="M210 160 Q 300 60 390 160 L390 420 L210 420 Z" fill={isNight ? "#110712" : "#fef3c7"} stroke="#5c2432" strokeWidth="6" />
        {/* Warm Reading Lamp on Table */}
        <rect x="140" y="560" width="320" height="14" rx="4" fill="#6e2b36" />
        <rect x="150" y="574" width="300" height="226" fill={isNight ? "#240b15" : "#ebd0c2"} />
        <circle cx="300" cy="510" r="28" fill="#fef08a" opacity="0.6" filter="blur(8px)" />
        <path d="M285 530 L315 530 L310 500 L290 500 Z" fill="#047857" />
      </svg>
    </div>
  );
};

export const BusStopBackground = ({ timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: isNight ? '#160814' : '#f5e8e4' }}>
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        {/* City Buildings Silhouettes */}
        <path d="M0 450 L60 410 L120 410 L180 470 L260 390 L340 390 L420 450 L520 420 L600 440 L600 800 L0 800 Z" fill={isNight ? "#240d1e" : "#e2cbc0"} />
        {/* Glass Bus Shelter */}
        <g transform="translate(100, 360)">
          <rect x="0" y="0" width="280" height="12" rx="4" fill="#5c1b2d" />
          <line x1="10" y1="12" x2="10" y2="280" stroke="#5c1b2d" strokeWidth="6" />
          <line x1="270" y1="12" x2="270" y2="280" stroke="#5c1b2d" strokeWidth="6" />
          {/* Translucent Glass Wall with raindrops */}
          <rect x="14" y="12" width="252" height="268" fill={isNight ? "rgba(248, 200, 206, 0.12)" : "rgba(255, 253, 249, 0.45)"} stroke="#f8c8ce" strokeWidth="1.5" />
          {/* Shelter Bench */}
          <rect x="25" y="190" width="230" height="10" rx="3" fill="#9a0002" />
        </g>
        {/* Bus Stop Round Sign */}
        <g transform="translate(440, 420)">
          <line x1="0" y1="0" x2="0" y2="220" stroke="#3b0914" strokeWidth="6" />
          <circle cx="0" cy="0" r="28" fill="#9a0002" stroke="#fffdf9" strokeWidth="4" />
          <text x="0" y="6" textAnchor="middle" fill="#fff" fontSize="16" fontWeight="bold">BUS</text>
        </g>
        {/* Wet Road with Neon Reflections */}
        <rect x="0" y="640" width="600" height="160" fill={isNight ? "#180612" : "#ddc5b8"} />
        <ellipse cx="240" cy="710" rx="140" ry="20" fill="#f8c8ce" opacity={isNight ? 0.35 : 0.6} filter="blur(6px)" />
      </svg>
    </div>
  );
};

export const BalconyBackground = ({ timeOfDay = 'night' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #110515 0%, #2b0c24 60%, #431232 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Distant City Skyline Lights */}
      {[50, 110, 180, 260, 340, 420, 500].map((x, i) => (
        <g key={i}>
          <rect x={x - 25} y={420 - (i % 3) * 40} width="50" height="240" fill="#21081a" />
          <circle cx={x} cy={440 - (i % 3) * 40} r="3" fill="#fef08a" opacity="0.8" />
          <circle cx={x - 10} cy={460 - (i % 3) * 40} r="2.5" fill="#fbcfe8" opacity="0.7" />
        </g>
      ))}
      {/* Big Moon */}
      <circle cx="480" cy="180" r="45" fill="#fef08a" opacity="0.9" filter="blur(2px)" />
      {/* Fairy Lights Swag */}
      <path d="M-20 220 Q 150 280 300 230 Q 450 280 620 220" stroke="#f8c8ce" strokeWidth="1.5" fill="none" opacity="0.7" />
      {[60, 130, 210, 300, 390, 480, 550].map((cx, i) => (
        <circle key={i} cx={cx} cy={225 + Math.sin(i) * 12} r="6" fill="#fef08a" filter="blur(1px)" />
      ))}
      {/* Wrought Iron Balcony Railing */}
      <rect x="0" y="580" width="600" height="220" fill="#180413" />
      <line x1="0" y1="580" x2="600" y2="580" stroke="#f8c8ce" strokeWidth="8" />
      {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380, 420, 460, 500, 540, 580].map((rx, idx) => (
        <path key={idx} d={`M${rx} 580 Q ${rx + 10} 630 ${rx} 680 L${rx} 780`} stroke="#9a0002" strokeWidth="4" fill="none" />
      ))}
    </svg>
  </div>
);

export const RooftopBackground = ({ timeOfDay = 'golden_hour' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #f43f5e 0%, #fb923c 45%, #fed7aa 80%, #fde68a 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Sunset City Skyline */}
      <path d="M0 480 L40 450 L90 450 L140 500 L220 420 L270 420 L310 380 L350 460 L440 430 L520 430 L600 490 L600 800 L0 800 Z" fill="#4c0519" opacity="0.85" />
      {/* Water Tower Silhouette */}
      <g transform="translate(120, 420)" fill="#3b0712">
        <rect x="0" y="0" width="36" height="30" rx="4" />
        <line x1="6" y1="30" x2="2" y2="60" stroke="#3b0712" strokeWidth="3" />
        <line x1="30" y1="30" x2="34" y2="60" stroke="#3b0712" strokeWidth="3" />
      </g>
      {/* Rooftop Parapet Wall */}
      <rect x="0" y="600" width="600" height="200" fill="#2d0612" />
      <line x1="0" y1="600" x2="600" y2="600" stroke="#f8c8ce" strokeWidth="6" />
      {/* String Lights Across Rooftop */}
      <path d="M-10 320 Q 300 400 610 320" stroke="#9a0002" strokeWidth="2" fill="none" />
      {[50, 120, 200, 290, 390, 480, 560].map((lx, i) => (
        <circle key={i} cx={lx} cy={335 + Math.sin(i * 0.8) * 16} r="7" fill="#fef08a" filter="blur(2px)" />
      ))}
    </svg>
  </div>
);

export const BeachBackground = ({ timeOfDay = 'golden_hour' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #fb7185 0%, #fdba74 40%, #fef08a 75%, #38bdf8 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Sun Sinking Into Horizon */}
      <circle cx="300" cy="480" r="50" fill="#fef08a" opacity="0.9" filter="blur(3px)" />
      {/* Ocean Waves Layer */}
      <rect x="0" y="480" width="600" height="150" fill="#0284c7" opacity="0.65" />
      <path d="M0 520 Q 150 510 300 525 Q 450 510 600 520 L600 630 L0 630 Z" fill="#0ea5e9" opacity="0.8" />
      <path d="M0 580 Q 200 565 400 585 Q 500 575 600 580 L600 630 L0 630 Z" fill="#e0f2fe" opacity="0.9" />
      {/* Soft Beach Sand */}
      <path d="M0 620 Q 300 590 600 610 L600 800 L0 800 Z" fill="#fde68a" />
      <path d="M0 660 Q 350 630 600 655 L600 800 L0 800 Z" fill="#fef08a" />
      {/* Palm Fronds Silhouette in Corner */}
      <g transform="translate(540, 80)" stroke="#4c0519" strokeWidth="4" fill="none">
        <path d="M40 0 Q -80 60 -160 140" />
        <path d="M40 0 Q -60 110 -120 210" />
        <path d="M40 0 Q 0 130 -40 230" />
      </g>
    </svg>
  </div>
);

export const BedroomBackground = ({ timeOfDay = 'night' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: '#260a1d' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Window Looking Out Into Starry Night */}
      <g transform="translate(340, 100)">
        <rect x="0" y="0" width="220" height="280" rx="6" fill="#0f0412" stroke="#5c1b2d" strokeWidth="8" />
        <circle cx="160" cy="60" r="24" fill="#fef08a" opacity="0.8" />
        <line x1="110" y1="0" x2="110" y2="280" stroke="#5c1b2d" strokeWidth="4" />
        <line x1="0" y1="140" x2="220" y2="140" stroke="#5c1b2d" strokeWidth="4" />
        <path d="M-8 0 Q 30 140 10 280" stroke="#9a0002" strokeWidth="16" fill="none" opacity="0.85" />
        <path d="M228 0 Q 190 140 210 280" stroke="#9a0002" strokeWidth="16" fill="none" opacity="0.85" />
      </g>
      {/* Fairy Lights Hanging from Ceiling */}
      <path d="M10 40 Q 160 110 320 50" stroke="#f8c8ce" strokeWidth="2" fill="none" />
      {[30, 85, 150, 220, 280].map((fx, i) => (
        <circle key={i} cx={fx} cy={45 + Math.sin(i) * 12} r="6" fill="#fef08a" filter="blur(2px)" />
      ))}
      {/* Soft Wooden Floor */}
      <rect x="0" y="580" width="600" height="220" fill="#3d1422" />
      {/* Bed Base & Fluffy Pillows */}
      <g transform="translate(60, 500)">
        <rect x="0" y="60" width="300" height="120" rx="12" fill="#fffdf9" stroke="#ebdcd0" strokeWidth="3" />
        <ellipse cx="60" cy="50" rx="35" ry="18" fill="#f8c8ce" />
        <ellipse cx="130" cy="50" rx="35" ry="18" fill="#fffdf9" stroke="#f8c8ce" strokeWidth="2" />
        <path d="M0 100 Q 150 80 300 100 L300 180 L0 180 Z" fill="#9a0002" opacity="0.85" />
      </g>
    </svg>
  </div>
);

export const CampfireBackground = ({ timeOfDay = 'night' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #09020a 0%, #170418 50%, #300c22 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Tall Pine Tree Silhouettes */}
      {[20, 90, 160, 440, 520, 580].map((tx, idx) => (
        <polygon key={idx} points={`${tx},220 ${tx - 45},480 ${tx + 45},480`} fill="#11030e" />
      ))}
      {/* Forest Ground */}
      <rect x="0" y="600" width="600" height="200" fill="#1b0615" />
      {/* Crackling Campfire & Glow */}
      <circle cx="300" cy="650" r="100" fill="#f97316" opacity="0.3" filter="blur(25px)" />
      <circle cx="300" cy="650" r="45" fill="#fef08a" opacity="0.4" filter="blur(10px)" />
      {/* Logs */}
      <path d="M250 670 L350 645" stroke="#451a03" strokeWidth="12" strokeLinecap="round" />
      <path d="M260 645 L340 670" stroke="#451a03" strokeWidth="12" strokeLinecap="round" />
      {/* Flames */}
      <path d="M280 655 Q 300 580 305 610 Q 320 570 325 655 Z" fill="#ea580c" />
      <path d="M290 655 Q 300 600 305 620 Q 312 600 315 655 Z" fill="#fef08a" />
    </svg>
  </div>
);

export const KyotoGardenBackground = ({ timeOfDay = 'day' }) => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #fef2f2 0%, #fee2e2 60%, #fed7aa 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Wooden Pagoda Silhouette */}
      <g transform="translate(420, 240)" fill="#7f1d1d" opacity="0.8">
        <path d="M-40 40 L60 40 L50 10 L-30 10 Z" />
        <rect x="-15" y="40" width="50" height="40" />
        <path d="M-55 90 L75 90 L60 60 L-40 60 Z" />
        <rect x="-20" y="90" width="60" height="50" />
      </g>
      {/* Zen Garden Pond */}
      <ellipse cx="280" cy="620" rx="220" ry="80" fill="#99f6e4" opacity="0.5" />
      {/* Arched Wooden Bridge */}
      <path d="M120 620 Q 280 540 440 620" stroke="#9a0002" strokeWidth="14" fill="none" />
      <path d="M130 632 Q 280 555 430 632" stroke="#7f1d1d" strokeWidth="8" fill="none" />
      {/* Red Maple Branches Framing Top */}
      <path d="M0 100 Q 140 180 240 120" stroke="#450a0a" strokeWidth="6" fill="none" />
      {[60, 110, 160, 210].map((mx, idx) => (
        <circle key={idx} cx={mx} cy={120 + Math.sin(idx) * 20} r="25" fill="#dc2626" opacity="0.85" filter="blur(3px)" />
      ))}
    </svg>
  </div>
);

export const StargazingBackground = () => (
  <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, #05010a 0%, #1e082b 40%, #3b0764 70%, #030712 100%)' }}>
    <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
      {/* Milky Way Band */}
      <path d="M0 120 Q 300 240 600 160" stroke="rgba(244, 114, 182, 0.25)" strokeWidth="120" fill="none" filter="blur(25px)" />
      {/* Shooting Star */}
      <line x1="120" y1="80" x2="240" y2="150" stroke="#fff" strokeWidth="2.5" opacity="0.85" strokeLinecap="round" />
      <circle cx="240" cy="150" r="4" fill="#fef08a" />
      {/* Rolling Meadow Hills */}
      <path d="M0 620 Q 300 560 600 630 L600 800 L0 800 Z" fill="#0c0a1f" />
      <path d="M0 670 Q 250 630 600 680 L600 800 L0 800 Z" fill="#060412" />
      {/* Picnic Blanket */}
      <ellipse cx="300" cy="690" rx="110" ry="26" fill="#9a0002" stroke="#f8c8ce" strokeWidth="3" />
    </svg>
  </div>
);

export const GenericIllustratedBackground = ({ setting, timeOfDay = 'day' }) => {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';
  const sky = isNight
    ? 'linear-gradient(180deg, #160717 0%, #331027 60%, #451233 100%)'
    : isGolden
    ? 'linear-gradient(180deg, #fbcfe8 0%, #fed7aa 60%, #fef3c7 100%)'
    : 'linear-gradient(180deg, #fff1f2 0%, #ffe4e6 50%, #fce7eb 100%)';
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden" style={{ background: sky }}>
      <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        {/* Soft Architecture Silhouette */}
        <path d="M0 480 Q 150 420 300 460 Q 450 420 600 480 L600 800 L0 800 Z" fill={isNight ? "#240b19" : "#ebd0c2"} opacity="0.8" />
        <rect x="0" y="600" width="600" height="200" fill={isNight ? "#190511" : "#dfc1b3"} />
        {/* Warm String Lights */}
        <path d="M0 240 Q 300 320 600 240" stroke="#f8c8ce" strokeWidth="1.5" fill="none" opacity="0.6" />
        {[50, 150, 260, 370, 480, 560].map((lx, i) => (
          <circle key={i} cx={lx} cy={250 + Math.sin(i) * 12} r="5" fill="#fef08a" filter="blur(1px)" />
        ))}
      </svg>
    </div>
  );
};

export const CustomImageBackground = ({
  imageUrl,
  locationName = 'Custom Location',
  timeOfDay = 'day'
}) => {
  const isNight = timeOfDay === 'night';
  const isGolden = timeOfDay === 'golden_hour';

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden bg-[#1f0b18]">
      <img
        src={imageUrl}
        alt={locationName || 'Scene Background'}
        className="w-full h-full object-cover object-center transform scale-105 transition-transform duration-1000 ease-out"
        loading="lazy"
      />
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-700"
        style={{
          background: isNight
            ? 'linear-gradient(180deg, rgba(15, 6, 23, 0.45) 0%, rgba(31, 11, 24, 0.2) 50%, rgba(15, 6, 23, 0.65) 100%)'
            : isGolden
            ? 'linear-gradient(180deg, rgba(251, 191, 36, 0.18) 0%, rgba(244, 63, 94, 0.12) 60%, rgba(154, 0, 2, 0.3) 100%)'
            : 'linear-gradient(180deg, rgba(255, 253, 249, 0.05) 0%, rgba(110, 13, 37, 0.08) 60%, rgba(74, 7, 23, 0.32) 100%)'
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ boxShadow: 'inset 0 0 80px rgba(74, 7, 23, 0.4)' }}
      />
    </div>
  );
};

export const PRESET_LOCATION_IMAGES = {
  city_street: '/scenes/city_street.png',
  school: '/scenes/school.png',
  market_street: '/scenes/market_street.png',
  corner_cafe: '/scenes/corner_cafe.png',
  cozy_home: '/scenes/cozy_home.png',
  cozy_room: '/scenes/cozy_room.png',
  ocean_bridge: '/scenes/ocean_bridge.png',
  green_hills: '/scenes/green_hills.png',
  flower_meadow: '/scenes/flower_meadow.png',
  sunny_beach: '/scenes/sunny_beach.png',
  seaside_promenade: '/scenes/seaside_promenade.png',
  window_room: '/scenes/window_room.png',
  sunset_city: '/scenes/sunset_city.png',
  school_courtyard: '/scenes/school_courtyard.png',
  school_track: '/scenes/school_track.png',
  hospital: '/scenes/hospital.png',
  heart_bridge_garden: '/scenes/heart_bridge_garden.png',
  mountain_highway: '/scenes/mountain_highway.png',
  carnival_park: '/scenes/carnival_park.png'
};

export const SceneBackgrounds = ({
  setting = 'city_street',
  customImageUrl = null,
  locationName = '',
  timeOfDay = 'day'
}) => {
  const activeImage =
    customImageUrl ||
    PRESET_LOCATION_IMAGES[setting] ||
    (typeof setting === 'string' &&
    (setting.startsWith('data:') ||
      setting.startsWith('http') ||
      setting.startsWith('/uploads') ||
      setting.startsWith('/scenes/'))
      ? setting
      : null);

  if (activeImage) {
    return (
      <CustomImageBackground
        imageUrl={activeImage}
        locationName={locationName}
        timeOfDay={timeOfDay}
      />
    );
  }

  switch (setting) {
    case 'cafe_interior':
      return <CafeInteriorBackground timeOfDay={timeOfDay} />;
    case 'park':
      return <ParkBackground timeOfDay={timeOfDay} />;
    case 'street_coffee_stall':
      return <StreetCoffeeStallBackground timeOfDay={timeOfDay} />;
    default:
      // Fallback to City Street image if unknown setting
      return (
        <CustomImageBackground
          imageUrl="/scenes/city_street.png"
          locationName={locationName || 'City Street'}
          timeOfDay={timeOfDay}
        />
      );
  }
};

