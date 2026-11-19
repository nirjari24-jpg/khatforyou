import React, { useEffect, useState } from 'react';
import { ShieldAlert, Lock } from 'lucide-react';
import { antiCaptureService } from '../services/antiCaptureService';

/**
 * Visual feedback toast when a screenshot or copy shortcut is deterred
 * during an active protected preview.
 * Scoped to preview mode only; does not block the entire website or editor.
 */
export const SecurityPrivacyShield = () => {
  const [shieldState, setShieldState] = useState({
    isPreviewProtected: false,
    isDeterrentActive: false,
    deterrentReason: ''
  });

  useEffect(() => {
    antiCaptureService.init();
    const unsubscribe = antiCaptureService.subscribe((state) => {
      setShieldState(state);
    });
    return () => unsubscribe();
  }, []);

  // Only render if a deterrent event was fired while a preview was active
  if (!shieldState.isPreviewProtected || !shieldState.isDeterrentActive) return null;

  return (
    <div
      id="khat-security-deterrent-toast"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100000] flex items-center space-x-2.5 px-4 py-2.5 rounded-full bg-[#2b050e]/95 text-white border border-[#f8c8ce]/40 shadow-2xl backdrop-blur-md animate-bounce select-none pointer-events-none"
    >
      <div className="w-5 h-5 rounded-full bg-red-600/30 flex items-center justify-center text-red-400">
        <Lock className="w-3 h-3 text-pink-300" />
      </div>
      <div className="text-xs font-medium">
        <span className="font-bold text-pink-200">Protected Preview: </span>
        <span className="text-white/80">Screen capture shortcut detected. Unlock to remove watermark & export.</span>
      </div>
    </div>
  );
};
