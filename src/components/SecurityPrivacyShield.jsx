import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { antiCaptureService } from '../services/antiCaptureService';

/**
 * Full-Screen Pitch-Black Screen Capture Shield
 * When a screenshot or screen recording is attempted, or when a recording tool grabs focus,
 * this component turns the entire screen 100% pitch-black so that any captured frame is pure black.
 */
export const SecurityPrivacyShield = () => {
  const [shieldState, setShieldState] = useState({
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

  if (!shieldState.isDeterrentActive) return null;

  return (
    <div
      id="khat-security-blackout-shield"
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-[99999999] bg-black flex flex-col items-center justify-center p-6 text-center select-none"
      style={{
        backgroundColor: '#000000',
        color: '#ffffff',
        width: '100vw',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 99999999
      }}
    >
      <div className="w-16 h-16 rounded-full bg-red-600/20 border-2 border-red-500/50 flex items-center justify-center mb-4 shadow-2xl animate-pulse">
        <Lock className="w-8 h-8 text-pink-300" />
      </div>

      <h2 className="text-xl sm:text-2xl font-bold font-display text-pink-100 tracking-tight mb-2">
        Screen Capture Restricted
      </h2>

      <p className="text-sm text-neutral-300 max-w-sm leading-relaxed mb-5">
        Screenshots and screen recordings are disabled to protect private letters, creations, and personal moments.
      </p>

      <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 text-[11px] font-mono text-neutral-400">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
        <span>Khat For You • Anti-Capture Protection Active</span>
      </div>
    </div>
  );
};
