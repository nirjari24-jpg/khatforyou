import React from 'react';
import { Lock, Sparkles } from 'lucide-react';

/**
 * Khat For You - Premium Anti-Crop Preview Watermark
 * 
 * Design Features:
 * 1. Repeating Diagonal Micro-Grid:
 *    Repeats "PREVIEW ONLY · KHAT FOR YOU (ख़त)" at a -24° angle across the entire container.
 *    Any crop (corners, header, center text) will inevitably contain the watermark text.
 * 2. Visual Elegance:
 *    Uses the site's signature cherry & cream palette with tuned opacity (0.18 - 0.22)
 *    so the creation's aesthetic remains stunning while preventing clean unpaid appropriation.
 * 3. Pass-Through Interactivity:
 *    pointer-events: none ensures user can still click "Open Envelope", flip pages, and play audio.
 */
export const PreviewWatermark = ({
  className = '',
  itemType = 'card', // 'card' | 'letter' | 'animated'
  showCenterBadge = true
}) => {
  const typeLabel = itemType === 'letter'
    ? 'Heartfelt Letter'
    : itemType === 'animated'
    ? 'Animated Story'
    : '3D Greeting Card';

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 z-40 pointer-events-none overflow-hidden select-none rounded-[inherit] ${className}`}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none'
      }}
    >
      {/* 1. Repeating Full-Surface Diagonal Lattice (Hard to remove via cropping) */}
      <div
        className="absolute -inset-[50%] w-[200%] h-[200%] flex flex-col justify-around rotate-[-22deg] opacity-[0.22] pointer-events-none"
        style={{
          transformOrigin: 'center center'
        }}
      >
        {Array.from({ length: 14 }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="flex items-center space-x-8 whitespace-nowrap text-[12px] sm:text-[13px] font-display font-black tracking-widest uppercase text-[#6e0d25]"
            style={{
              transform: `translateX(${rowIdx % 2 === 0 ? '-40px' : '40px'})`
            }}
          >
            {Array.from({ length: 8 }).map((_, colIdx) => (
              <span key={colIdx} className="inline-flex items-center space-x-3">
                <span className="drop-shadow-xs">PREVIEW ONLY</span>
                <span className="text-[#9a0002]">•</span>
                <span className="font-serif italic font-bold">KHAT FOR YOU</span>
                <span className="text-[10px] text-[#9a0002]/80 font-normal">ख़त</span>
                <span className="text-[#9a0002]">•</span>
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* 2. Top-Right Anti-Crop Corner Ribbon */}
      <div className="absolute top-3 right-3 z-50 pointer-events-none">
        <div className="px-2.5 py-1 rounded-full bg-[#3b0914]/75 backdrop-blur-md border border-[#f8c8ce]/40 text-[#fff0f2] shadow-md flex items-center space-x-1.5 text-[10px] font-bold">
          <Lock className="w-2.5 h-2.5 text-[#f8c8ce]" />
          <span>Preview Only</span>
        </div>
      </div>

      {/* 3. Central Semi-Transparent Seal Crest (Hard to crop out from center body) */}
      {showCenterBadge && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-4">
          <div className="px-5 py-3 rounded-2xl bg-[#fffdf9]/80 backdrop-blur-xs border-2 border-[#9a0002]/30 shadow-lg text-center space-y-0.5 max-w-[280px]">
            <div className="flex items-center justify-center space-x-1.5 text-[#9a0002]">
              <Lock className="w-3.5 h-3.5" />
              <span className="text-[11px] font-black uppercase tracking-wider font-display">
                Preview Only · Khat For You
              </span>
            </div>
            <p className="text-[9.5px] text-[#6e0d25] font-medium leading-tight">
              Unlock via UPI to remove watermark, share secret link & export
            </p>
          </div>
        </div>
      )}

      {/* 4. Bottom-Left Watermark ID */}
      <div className="absolute bottom-2.5 left-3 z-50 pointer-events-none">
        <span className="text-[9px] font-mono font-bold text-[#6e0d25]/60 uppercase tracking-wider">
          khatforyou.com • Unpaid Preview
        </span>
      </div>
    </div>
  );
};
