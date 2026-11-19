import React, { useEffect, useState, useRef } from 'react';
import { antiCaptureService } from '../services/antiCaptureService';
import { Lock } from 'lucide-react';

/**
 * Khat For You - Protected Preview Area Container
 * 
 * Scoped protection wrapper for Card, Letter, and Animated Story previews.
 * Features:
 * 1. Blocks right-click context menu (prevents "Save image as...", "Inspect element")
 * 2. Blocks drag & drop of canvas and imagery
 * 3. Enforces user-select: none across the preview contents
 * 4. Intercepts PrintScreen / screenshot hotkeys and applies momentary blur shield
 * 
 * Scope: Strictly local to this container. Does NOT impede normal editing
 * in CardEditorStudio or typing anywhere else on the site.
 */
export const ProtectedPreviewContainer = ({
  children,
  isProtected = true,
  className = '',
  style = {}
}) => {
  const containerRef = useRef(null);
  const [isDeterred, setIsDeterred] = useState(false);

  useEffect(() => {
    if (!isProtected) return;

    antiCaptureService.registerProtectedPreview(containerRef.current);

    const unsubscribe = antiCaptureService.subscribe((state) => {
      setIsDeterred(state.isDeterrentActive);
    });

    return () => {
      unsubscribe();
      antiCaptureService.unregisterProtectedPreview();
    };
  }, [isProtected]);

  const handleContextMenu = (e) => {
    if (isProtected) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleDragStart = (e) => {
    if (isProtected) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={handleContextMenu}
      onDragStart={handleDragStart}
      className={`relative select-none ${className} ${
        isDeterred ? 'transition-all duration-75 filter blur-lg scale-[0.99] opacity-40' : 'transition-all duration-300'
      }`}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        ...style
      }}
    >
      {children}

      {/* Momentary Visual Shield when screenshot key is pressed */}
      {isDeterred && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 rounded-[inherit] text-white p-4 text-center pointer-events-none animate-fadeIn"
        >
          <div className="w-10 h-10 rounded-full bg-red-600/30 border border-red-500/50 flex items-center justify-center mb-2">
            <Lock className="w-5 h-5 text-pink-300" />
          </div>
          <p className="text-sm font-bold font-display text-pink-200">
            Preview Capture Restricted
          </p>
          <p className="text-xs text-white/70 max-w-xs mt-1">
            Please unlock with UPI to download or share the unwatermarked creation.
          </p>
        </div>
      )}
    </div>
  );
};
