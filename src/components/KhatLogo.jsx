import React from 'react';

export const KhatLogo = ({
  variant = 'dark-bg',
  size = 'default',
  showTagline = true,
  taglineText = null,
  className = ''
}) => {
  const isDarkBg = variant === 'dark-bg';

  return (
    <div className={`flex flex-col select-none ${className}`}>
      {/* Main Title Row: Khat + cursive For You */}
      <div className="relative inline-flex items-baseline space-x-1">
        <span
          className={`font-serif italic font-bold tracking-tight ${
            size === 'large'
              ? 'text-3xl sm:text-4xl'
              : size === 'small'
              ? 'text-xl'
              : 'text-2xl'
          } ${
            isDarkBg
              ? 'text-[#fff5f6] drop-shadow-sm'
              : 'text-[#8a0a1f]'
          }`}
          style={{ fontFamily: "'Playfair Display', 'Fraunces', Georgia, serif" }}
        >
          Khat
        </span>

        <span
          className={`font-script italic -ml-1.5 transform -translate-y-0.5 opacity-95 ${
            size === 'large'
              ? 'text-2xl sm:text-3xl'
              : size === 'small'
              ? 'text-sm'
              : 'text-lg sm:text-xl'
          } ${
            isDarkBg
              ? 'text-[#f8d7c4]'
              : 'text-[#a86838]'
          }`}
          style={{ fontFamily: "'Great Vibes', 'Caveat', cursive" }}
        >
          For You
        </span>
      </div>

      {/* Divider line & Tagline */}
      {showTagline && (
        <div className="mt-1.5 max-w-[200px]">
          <div
            className={`h-[1px] w-full mb-1.5 ${
              isDarkBg ? 'bg-[#f8c8ce]/30' : 'bg-[#d8c8b4]'
            }`}
          />
          <p
            className={`text-xs font-handwritten text-base leading-snug font-bold ${
              isDarkBg ? 'text-[#ffd1d8]' : 'text-[#8a0a1f]'
            }`}
          >
            {taglineText || (
              <>
                Some feelings deserve <br />
                their own little world.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
};
