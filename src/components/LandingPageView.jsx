import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Sparkles,
  Heart,
  Eye,
  EyeOff,
  User,
  Lock,
  Mail,
  Volume2,
  VolumeX,
  RotateCcw
} from 'lucide-react';
import { soundEngine } from '../services/audioSynth';
import { triggerFX } from '../services/fxEngine';
import { loginUser, registerUser, logoutUser, getCurrentUser } from '../services/authService';
import { KhatLogo } from './KhatLogo';

export const LandingPageView = ({
  onStartCreating,
  onExploreTemplates,
  onOpenLogin,
  onOpenRegister,
  onOpenAnimated,
  onStartCard,
  onStartLetter,
  onAuthSuccess,
  currentUser
}) => {
  // Envelope opening and letter sliding states
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [letterExtracted, setLetterExtracted] = useState(false);
  const [isPlayingTune, setIsPlayingTune] = useState(false);

  // In-page Login / Register Tab State
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regError, setRegError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuthCard, setShowAuthCard] = useState(false);

  const animTimeoutRef = useRef(null);
  const authSectionRef = useRef(null);

  // ================= AUTOMATIC ENVELOPE OPENING ON ARRIVAL =================
  useEffect(() => {
    // When user arrives, smoothly open the envelope and slide out the letter
    const t1 = setTimeout(() => {
      setEnvelopeOpened(true);
      try {
        soundEngine.playSuccess();
        triggerFX('hearts');
      } catch (err) { }
    }, 700);

    const t2 = setTimeout(() => {
      setLetterExtracted(true);
    }, 1300);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(animTimeoutRef.current);
    };
  }, []);

  const handleOpenEnvelope = () => {
    clearTimeout(animTimeoutRef.current);
    if (letterExtracted || envelopeOpened) {
      // Smoothly fold letter back into envelope:
      // 1. Slide letter down into pocket
      soundEngine.playPop();
      setLetterExtracted(false);
      // 2. Once letter is safely tucked inside pocket, close the top flap
      animTimeoutRef.current = setTimeout(() => {
        setEnvelopeOpened(false);
      }, 650);
    } else {
      // Smoothly open envelope and extract letter:
      // 1. Open the top flap
      soundEngine.playSuccess();
      triggerFX('hearts');
      setEnvelopeOpened(true);
      // 2. Once flap is open, slide letter upwards out of pocket
      animTimeoutRef.current = setTimeout(() => {
        setLetterExtracted(true);
      }, 450);
    }
  };

  const handleToggleTune = () => {
    soundEngine.playPop();
    setIsPlayingTune(!isPlayingTune);
  };

  const isUserLoggedIn = Boolean(currentUser && currentUser.isLoggedIn);

  const handleStartCreatingClick = () => {
    try {
      soundEngine.playSuccess();
      triggerFX('sparkles');
    } catch (e) { }

    if (onStartCreating) onStartCreating();
  };

  const handleStartWritingClick = (tab = 'login') => {
    try {
      soundEngine.playSuccess();
      triggerFX('sparkles');
    } catch (e) { }

    if (isUserLoggedIn) {
      if (onStartCreating) onStartCreating();
      return;
    }
    if (tab === 'register' && onOpenRegister) {
      onOpenRegister();
      return;
    }
    if (onOpenLogin) {
      onOpenLogin();
      return;
    }
    setAuthTab(tab);
    setShowAuthCard(true);
    setTimeout(() => {
      if (authSectionRef.current) {
        authSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 120);
  };

  const scrollToAuth = (tab = 'login') => {
    handleStartWritingClick(tab);
  };

  // ================= DIRECT LOGIN SUBMISSION =================
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    setIsSubmitting(true);
    try {
      const user = loginUser({ emailOrUsername: loginEmail, password: loginPassword });
      soundEngine.playSuccess();
      triggerFX('hearts');
      setTimeout(() => {
        if (onAuthSuccess) onAuthSuccess(user);
        else onStartCreating();
      }, 700);
    } catch (err) {
      soundEngine.playPop();
      setLoginError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ================= DIRECT REGISTER SUBMISSION =================
  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setRegError('');

    if (regPassword !== regConfirmPassword) {
      soundEngine.playPop();
      setRegError('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = registerUser({
        fullName: regFullName,
        emailOrUsername: regEmail,
        password: regPassword
      });
      soundEngine.playSuccess();
      triggerFX('sparkles');
      setTimeout(() => {
        if (onAuthSuccess) onAuthSuccess(user);
        else onStartCreating();
      }, 700);
    } catch (err) {
      soundEngine.playPop();
      setRegError(err.message || 'Registration failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Social Login Handler
  const handleSocialAuth = (provider) => {
    soundEngine.playPop();
    const demoName = provider === 'Google' ? 'Google Lover' : provider === 'Apple' ? 'Apple User' : 'Sweet Creator';
    const user = loginUser({
      emailOrUsername: `${demoName.toLowerCase()}@${provider.toLowerCase()}.com`,
      password: 'password123'
    });
    triggerFX('sparkles');
    setTimeout(() => {
      if (onAuthSuccess) onAuthSuccess(user);
      else onStartCreating();
    }, 700);
  };

  return (
    <div className="min-h-screen w-full bg-[#faf5ee] text-[#3b0914] flex flex-col justify-between overflow-x-hidden font-body select-none relative">
      {/* Decorative Ribbon Cherries in Top Corners (from Preview) */}
      <div className="absolute top-4 sm:top-6 left-4 sm:left-8 w-10 sm:w-14 pointer-events-none z-20 opacity-95">
        <img
          src="/auth/cherries_top_left.png"
          alt="Cherries"
          className="w-full h-auto drop-shadow-xs"
        />
      </div>
      <div className="absolute top-4 sm:top-6 right-4 sm:right-8 text-2xl sm:text-3xl pointer-events-none z-20 filter drop-shadow-xs">
        🎀
      </div>

      {/* Top Header Navigation Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-2.5 sm:pt-3.5 flex items-center justify-between relative z-30">
        <div
          onClick={() => {
            try { soundEngine.playPop(); } catch (e) { }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center space-x-2.5 pl-6 sm:pl-8 cursor-pointer group hover:opacity-95 transition-all"
          title="Khat For You"
        >
          <KhatLogo variant="light-bg" size="medium" showTagline={false} />
          <span className="hidden sm:inline-block text-[10.5px] font-serif italic text-[#883144] border-l border-[#ecd0c8] pl-2.5 leading-tight">
            Little Cards,<br />Big Feelings
          </span>
        </div>

        {/* Right Navigation Actions */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 pr-6 sm:pr-8">
          {isUserLoggedIn ? (
            <div className="flex items-center space-x-2">
              <span className="hidden sm:inline-block text-[11px] font-bold text-[#883144] px-2.5 py-1 rounded-full bg-[#fffdf9] border border-[#f8c8ce]">
                🎀 Hi, {currentUser.name || currentUser.fullName || 'Sweetheart'}
              </span>
              <button
                onClick={() => {
                  try { soundEngine.playSuccess(); } catch (e) { }
                  if (onStartCreating) onStartCreating();
                }}
                className="px-3.5 py-1.5 sm:px-4 sm:py-1.5 rounded-full bg-[#8f0f23] hover:bg-[#a6132b] text-white font-bold text-xs shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                Go to Studio →
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <button
                id="header-login-btn"
                onClick={() => {
                  try { soundEngine.playPop(); } catch (e) { }
                  if (onOpenLogin) onOpenLogin();
                  else handleStartWritingClick('login');
                }}
                className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full bg-[#fffdf9] hover:bg-[#fdeaea] border border-[#f8c8ce] text-[#8f0f23] font-bold text-xs transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-xs"
              >
                Login
              </button>
              <button
                id="header-register-btn"
                onClick={() => {
                  try { soundEngine.playPop(); } catch (e) { }
                  if (onOpenRegister) onOpenRegister();
                  else handleStartWritingClick('register');
                }}
                className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full bg-[#8f0f23] hover:bg-[#a6132b] text-white font-bold text-xs shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                Register ♥
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ================= HERO SECTION (EXACT PREVIEW REPLICA) ================= */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-2 sm:py-4 max-w-5xl mx-auto w-full relative z-10 text-center">
        {/* Bottom Corner Accents from Preview */}
        <div className="absolute bottom-4 left-4 sm:left-6 text-xl sm:text-2xl pointer-events-none select-none filter drop-shadow-xs">
          🎀
        </div>
        <div className="absolute bottom-4 right-4 sm:right-6 w-7 sm:w-10 pointer-events-none select-none opacity-90">
          <img
            src="/auth/cherries_top_left.png"
            alt="Cherries"
            className="w-full h-auto drop-shadow-xs transform scale-x-[-1]"
          />
        </div>

        {/* ================= LINE 1: TURN YOUR WORDS INTO ================= */}
        <div className="w-full text-center select-none pt-1 sm:pt-2 mb-1.5 sm:mb-2.5">
          <h1 className="font-britannic text-[#8f0f23] tracking-tight uppercase leading-[0.92] text-2xl sm:text-4xl md:text-5xl lg:text-6xl drop-shadow-xs scale-y-[1.06] inline-block transform origin-bottom">
            TURN YOUR WORDS INTO
          </h1>
        </div>

        {/* ================= LINE 2: KH [ 3D ENVELOPE ] AT ================= */}
        <div className="flex items-center justify-center relative z-10 w-full max-w-5xl mx-auto">
          {/* Left: KH */}
          <div className="relative select-none shrink-0 flex items-center">
            <span className="font-britannic text-[#8f0f23] tracking-tighter uppercase leading-[0.88] text-6xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[112px] drop-shadow-xs scale-y-[1.08] inline-block transform origin-bottom">
              KH
            </span>
            {/* Cute silk red ribbon bow tied to bottom-left foot of K (exact preview match) */}
            <span className="absolute -left-2 sm:-left-3.5 bottom-1 sm:bottom-2.5 text-xl sm:text-3xl select-none filter drop-shadow-sm animate-pulse">
              🎀
            </span>
          </div>

          {/* Center: 3D Animated Unboxing Love Envelope (Matches Preview Centerpiece) */}
          <div className="mx-2 sm:mx-3.5 md:mx-5 relative z-20 shrink-0">
            <div
              onClick={handleOpenEnvelope}
              className="cursor-pointer relative w-56 sm:w-68 md:w-76 lg:w-[325px] h-38 sm:h-46 md:h-52 transition-transform duration-500 hover:scale-[1.02] rotate-[-2deg]"
              style={{ perspective: '1100px' }}
              title="Click to open or fold envelope!"
            >
              {/* Envelope Back Base Wall with Soft Inner Glow & Rounded Corners */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#7e0818] via-[#940d21] to-[#590410] rounded-3xl shadow-[0_22px_45px_-10px_rgba(75,5,15,0.45),0_0_0_1px_rgba(255,215,160,0.2)] overflow-hidden">
                {/* Inside Pattern / Silk Liner (Visible when flap opens and letter slides out) */}
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage: `radial-gradient(circle at 10px 10px, #ffd799 1.5px, transparent 1.5px)`,
                    backgroundSize: '16px 16px'
                  }}
                />
              </div>

              {/* Layer 1: Open Back Flap (Permanently joint to top edge of envelope, unfolds upwards when open) */}
              <div
                className="absolute left-0 right-0 z-[5] pointer-events-none"
                style={{
                  top: '-98px',
                  height: '100px',
                  transformOrigin: 'bottom center',
                  transform: envelopeOpened ? 'scaleY(1)' : 'scaleY(0)',
                  opacity: envelopeOpened ? 1 : 0,
                  transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease'
                }}
              >
                <svg viewBox="0 0 400 100" className="w-full h-full filter drop-shadow-[0_-5px_10px_rgba(30,2,6,0.35)]" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="openBackFlapGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                      <stop offset="0%" stopColor="#8d0c1e" />
                      <stop offset="100%" stopColor="#5d0510" />
                    </linearGradient>
                    <pattern id="openBackDots" x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
                      <circle cx="7" cy="7" r="1.1" fill="#f5d799" fillOpacity="0.25" />
                    </pattern>
                  </defs>
                  {/* Flap body pointing UP from bottom edge with rounded corners joint to envelope body */}
                  <path
                    d="M 24 100 Q 24 88 44 80 L 200 0 L 356 80 Q 376 88 376 100 Z"
                    fill="url(#openBackFlapGrad)"
                  />
                  <path
                    d="M 24 100 Q 24 88 44 80 L 200 0 L 356 80 Q 376 88 376 100 Z"
                    fill="url(#openBackDots)"
                  />
                  {/* Gold piping along the upper V-edges with smooth rounded base corners */}
                  <path
                    d="M 24 100 Q 24 88 44 80 L 200 0 L 356 80 Q 376 88 376 100"
                    fill="none"
                    stroke="#e6ba6e"
                    strokeWidth="1.5"
                    strokeOpacity="0.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Inner Stitched Accent Line */}
                  <path
                    d="M 32 100 Q 32 90 50 82 L 200 10 L 350 82 Q 368 90 368 100"
                    fill="none"
                    stroke="#f5d799"
                    strokeWidth="0.8"
                    strokeDasharray="4 3"
                    strokeOpacity="0.5"
                  />
                </svg>
              </div>

              {/* Sliding Parchment Letter (Extracts and unfolds upwards out of pocket!) */}
              <div
                className={`absolute left-3 sm:left-4 right-3 sm:right-4 bg-gradient-to-b from-[#fffefc] via-[#fffcf6] to-[#fbf4ea] rounded-xl p-3 sm:p-4 border border-[#ebdcd0] shadow-[0_14px_30px_rgba(35,8,14,0.28)] transition-all duration-700 ease-out z-10 ${letterExtracted
                  ? '-translate-y-12 sm:-translate-y-16 md:-translate-y-20 rotate-[-1deg] shadow-xl scale-100 opacity-100 pointer-events-auto'
                  : envelopeOpened
                    ? 'translate-y-1 sm:translate-y-2 scale-95 opacity-80 pointer-events-none'
                    : 'translate-y-10 scale-90 opacity-0 pointer-events-none'
                  }`}
              >
                {/* Vintage inner gold frame border */}
                <div className="absolute inset-1.5 sm:inset-2 border border-[#dfc3a5]/50 rounded-lg pointer-events-none" />

                {/* Top Calligraphy Header & Stamp */}
                <div className="flex items-center justify-between pb-1 border-b border-[#f5e6e8] mb-1 sm:mb-1.5 relative z-10">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-script text-sm sm:text-base text-[#8f0f23] font-bold leading-none">
                      Khat for You,
                    </span>
                    <span className="text-[10px] text-[#9a0002] animate-pulse">♥</span>
                  </div>
                  <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#fdeaea] text-[#8f0f23] font-mono tracking-tight border border-[#f5c6cb]">
                    AIRMAIL
                  </span>
                </div>

                {/* Romantic Handwritten Note */}
                <p className="font-serif italic text-[10.5px] sm:text-[11.5px] md:text-xs text-[#4a0717] leading-relaxed text-left relative z-10">
                  "Some feelings deserve their own little world... Every little card carries a piece of my heart that belongs only to you."
                </p>

                {/* Signature */}
                <div className="pt-1.5 mt-1.5 flex items-center justify-between border-t border-[#f5e6e8] relative z-10">
                  <span className="font-script text-xs sm:text-sm text-[#9a0002] leading-none">with all my love ♥</span>
                  <span className="text-[8.5px] text-[#9a0002] font-serif italic">forever</span>
                </div>

                {/* Confetti sparkle when extracted */}
                {letterExtracted && (
                  <div className="absolute -top-2.5 -right-1.5 text-sm sm:text-base animate-bounce">💖</div>
                )}
              </div>

              {/* Envelope Front Pocket (Left, Right, Bottom Flaps Seamlessly Overlapped) */}
              <div className="absolute inset-0 z-20 pointer-events-none rounded-3xl overflow-hidden">
                <svg viewBox="0 0 400 260" className="w-full h-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="leftFlapGrad" x1="0%" y1="0%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor="#7d0717" />
                      <stop offset="100%" stopColor="#680410" />
                    </linearGradient>
                    <linearGradient id="rightFlapGrad" x1="100%" y1="0%" x2="0%" y2="50%">
                      <stop offset="0%" stopColor="#760614" />
                      <stop offset="100%" stopColor="#62030e" />
                    </linearGradient>
                    <linearGradient id="bottomFlapGrad" x1="50%" y1="100%" x2="50%" y2="0%">
                      <stop offset="0%" stopColor="#56030c" />
                      <stop offset="50%" stopColor="#820a1a" />
                      <stop offset="100%" stopColor="#990f23" />
                    </linearGradient>
                  </defs>

                  {/* Left Pocket Flap */}
                  <path d="M 0 0 L 0 260 L 210 135 Z" fill="url(#leftFlapGrad)" />

                  {/* Right Pocket Flap */}
                  <path d="M 400 0 L 400 260 L 190 135 Z" fill="url(#rightFlapGrad)" />

                  {/* Bottom Pocket Flap (Folds UP over Left & Right) */}
                  <g className="filter drop-shadow-[0_-5px_8px_rgba(30,2,6,0.45)]">
                    <path d="M 0 260 L 400 260 L 200 108 Z" fill="url(#bottomFlapGrad)" />
                    {/* Delicate Gold Trim along the bottom flap's top edges */}
                    <path
                      d="M 0 260 L 200 108 L 400 260"
                      fill="none"
                      stroke="#e6ba6e"
                      strokeWidth="1.5"
                      strokeOpacity="0.85"
                    />
                    {/* Inner gold stitch line */}
                    <path
                      d="M 14 260 L 200 118 L 386 260"
                      fill="none"
                      stroke="#f5d799"
                      strokeWidth="0.8"
                      strokeDasharray="4 3"
                      strokeOpacity="0.5"
                    />
                  </g>
                </svg>
              </div>

              {/* Top-Right Vintage Postage Stamp & Postmark Cancellation */}
              <div className="absolute top-2.5 right-3 sm:top-3 sm:right-4 z-[22] pointer-events-none select-none flex items-center space-x-1.5 opacity-90">
                {/* Vintage Circular Postmark */}
                <div className="hidden sm:flex flex-col items-center justify-center rotate-[-12deg] opacity-75">
                  <div className="w-10 h-10 rounded-full border border-[#f7c2c9]/60 flex flex-col items-center justify-center text-[6.5px] text-[#fce2e6] font-mono leading-none tracking-tight">
                    <span>KHAT POST</span>
                    <span className="font-bold text-[7.5px] my-0.5 text-[#ffccd3]">14 FEB</span>
                    <span>AIRMAIL</span>
                  </div>
                </div>

                {/* Postage Stamp with scalloped/serrated border */}
                <div className="w-9 sm:w-11 h-11 sm:h-13 bg-[#fffaf5] p-1 rounded-sm shadow-md border-2 border-dashed border-[#e8a5af] flex flex-col items-center justify-between rotate-[3deg]">
                  <div className="w-full h-full bg-gradient-to-br from-[#fdeaea] to-[#f8cad0] border border-[#f3bac2] rounded flex flex-col items-center justify-center">
                    <span className="text-xs">💌</span>
                    <span className="text-[6.5px] font-bold text-[#8f0f23] tracking-wider mt-0.5">LOVE</span>
                    <span className="text-[5.5px] text-[#883144] font-mono">14¢</span>
                  </div>
                </div>
              </div>

              {/* Khat For You Brand Logo on Envelope Front */}
              <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-[25] flex flex-col items-center pointer-events-none select-none">
                <KhatLogo variant="dark-bg" size="small" showTagline={false} />
              </div>

              {/* Top Front Closing Flap (With Wax Seal, hinged permanently at top edge) */}
              <div
                className="absolute top-0 left-0 right-0 z-30 pointer-events-none"
                style={{
                  height: '140px',
                  transformOrigin: 'top center',
                  transform: envelopeOpened ? 'rotateX(100deg)' : 'rotateX(0deg)',
                  opacity: envelopeOpened ? 0 : 1,
                  transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.35s ease'
                }}
              >
                {/* Flap Wrapper with rounded-t-3xl matching envelope body exactly */}
                <div className="w-full h-[170px] rounded-t-3xl overflow-hidden pointer-events-none">
                  <svg
                    viewBox="0 0 400 140"
                    className="w-full h-[140px] filter drop-shadow-[0_10px_16px_rgba(25,2,5,0.55)]"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="topFrontFlapGrad" x1="0%" y1="0%" x2="50%" y2="100%">
                        <stop offset="0%" stopColor="#ab1529" />
                        <stop offset="45%" stopColor="#8d0c1e" />
                        <stop offset="100%" stopColor="#670512" />
                      </linearGradient>
                    </defs>
                    {/* Flap Body pointing DOWN from top edge with rounded corners matching envelope body */}
                    <path
                      d="M 0 24 A 24 24 0 0 1 24 0 L 376 0 A 24 24 0 0 1 400 24 L 200 140 Z"
                      fill="url(#topFrontFlapGrad)"
                    />
                    {/* Gold piping along the downward V-edges */}
                    <path
                      d="M 0 24 L 200 140 L 400 24"
                      fill="none"
                      stroke="#f3cf7a"
                      strokeWidth="2"
                      strokeOpacity="0.9"
                    />
                    {/* Flap Inner Stitched Accent Line */}
                    <path
                      d="M 12 28 L 200 130 L 388 28"
                      fill="none"
                      stroke="#d49a3c"
                      strokeWidth="0.8"
                      strokeDasharray="4 3"
                      strokeOpacity="0.6"
                    />
                  </svg>
                </div>

                {/* 3D Gold Wax Seal Medallion mounted right at the flap's V-point! */}
                <div
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-40 transition-transform duration-300 hover:scale-110 active:scale-95 pointer-events-auto cursor-pointer"
                  title="Click wax seal to open letter!"
                >
                  <div className="relative w-12 sm:w-14 md:w-[58px] h-12 sm:h-14 md:h-[58px] flex items-center justify-center">
                    {/* Organic Melted Wax Outer Contour with Bevel & Shadow */}
                    <div
                      className="w-full h-full flex items-center justify-center relative select-none"
                      style={{
                        background: 'radial-gradient(circle at 34% 30%, #fff3ce 0%, #eab04a 25%, #c48021 60%, #764408 100%)',
                        boxShadow: '0 8px 18px -2px rgba(35,4,8,0.55), inset 0 2px 3.5px rgba(255,255,255,0.85), inset 0 -2.5px 5px rgba(70,30,5,0.7)',
                        borderRadius: '48% 52% 49% 51% / 51% 48% 52% 49%'
                      }}
                    >
                      {/* Inner Recessed Stamped Center */}
                      <div
                        className="w-[72%] h-[72%] rounded-full flex items-center justify-center relative"
                        style={{
                          background: 'radial-gradient(circle at 36% 34%, #eec268 0%, #bd7d21 55%, #8a4f0d 100%)',
                          boxShadow: 'inset 0 2.5px 5px rgba(60,25,5,0.65), 0 1px 2px rgba(255,245,215,0.7)',
                          border: '1.3px solid rgba(255,240,195,0.7)'
                        }}
                      >
                        <span
                          className="font-script italic text-lg sm:text-2xl font-bold text-[#3d1204] -mt-0.5"
                          style={{
                            textShadow: '0 1px 1px rgba(255,245,200,0.65), 0 -1px 1px rgba(45,15,4,0.8)'
                          }}
                        >
                          K
                        </span>
                      </div>
                      {/* Wax Gloss Glint */}
                      <div className="absolute top-1 left-2 w-2.5 h-1.5 rounded-full bg-white/65 rotate-[-30deg] blur-[0.25px]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: AT */}
          <div className="relative select-none shrink-0 flex items-center">
            <span className="font-britannic text-[#8f0f23] tracking-tighter uppercase leading-[0.88] text-6xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[112px] drop-shadow-xs scale-y-[1.08] inline-block transform origin-bottom">
              AT
            </span>
            {/* Cute silk red ribbon bow on top-right of T (exact preview match) */}
            <span className="absolute -right-2 sm:-right-3.5 top-0.5 sm:top-2 text-xl sm:text-3xl select-none filter drop-shadow-sm animate-pulse">
              🎀
            </span>
          </div>
        </div>

        {/* ================= PILL ACTION BUTTONS (START CREATING) ================= */}
        <div className="pt-4 sm:pt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-3.5">
          <button
            id="start-creating-hero-btn"
            onClick={handleStartCreatingClick}
            className="flex items-center space-x-2 px-6 sm:px-8 py-3 sm:py-3.5 rounded-full bg-[#8f0f23] hover:bg-[#a6132b] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#8f0f23]/25 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <span>Start Creating Free</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              soundEngine.playPop();
              if (onExploreTemplates) onExploreTemplates();
              else if (onStartCreating) onStartCreating();
            }}
            className="flex items-center space-x-1.5 px-5 sm:px-6 py-3 sm:py-3.5 rounded-full bg-[#fffaf3] hover:bg-[#fbf0ea] border border-[#ecdcd5] text-[#7e2a3c] font-semibold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#9a0002]" />
            <span>Explore Templates</span>
          </button>
        </div>

        {/* ================= COQUETTE LOGIN & REGISTER CARD (EXACT REFERENCE STYLING) ================= */}
        {showAuthCard && (
          <section
            ref={authSectionRef}
            className="w-full max-w-xl mx-auto mt-10 sm:mt-14 animate-fadeIn"
          >
            <div className="bg-[#fffdf9] rounded-3xl p-6 sm:p-8 border-2 border-[#f2c4cb] shadow-xl relative">
              {/* Ribbon Bow on top */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-2xl filter drop-shadow-xs">
                🎀
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowAuthCard(false)}
                className="absolute top-4 right-4 text-xs font-bold text-[#883144] hover:text-[#9a0002] cursor-pointer px-2 py-1 rounded-full hover:bg-[#fdeaea]"
                title="Close"
              >
                ✕
              </button>

              {/* Top Tab Pill Switcher (Login / Register) */}
              <div className="flex items-center justify-center max-w-xs mx-auto mb-6 p-1 rounded-full bg-[#fcedef] border border-[#f8c8ce]">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setAuthTab('login');
                  }}
                  className={`flex-1 py-1.5 px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${authTab === 'login'
                    ? 'bg-[#9a0002] text-white shadow-sm'
                    : 'text-[#883144] hover:text-[#9a0002]'
                    }`}
                >
                  Login ♥
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    setAuthTab('register');
                  }}
                  className={`flex-1 py-1.5 px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${authTab === 'register'
                    ? 'bg-[#9a0002] text-white shadow-sm'
                    : 'text-[#883144] hover:text-[#9a0002]'
                    }`}
                >
                  Register
                </button>
              </div>

              {/* ================= TAB 1: LOGIN ================= */}
              {authTab === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4 max-w-sm mx-auto text-left">
                  {loginError && (
                    <div className="p-2.5 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] text-xs font-semibold text-center animate-shake">
                      {loginError}
                    </div>
                  )}

                  {/* Email / Username Input */}
                  <div className="relative">
                    <User className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Email or Username"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                  </div>

                  {/* Password Input with show/hide */}
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#883144] hover:text-[#9a0002] cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Forgot Password link */}
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => alert('Password reset link sent to your registered email! ♥')}
                      className="text-[11px] font-semibold text-[#883144] hover:text-[#9a0002] cursor-pointer"
                    >
                      Forgot Password? ♥
                    </button>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/25 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Logging in...' : 'Login ♥'}
                  </button>

                  {/* Social Login */}
                  <div className="pt-2 text-center space-y-2.5">
                    <span className="text-[10px] text-[#883144] block">or continue with</span>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Google')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                        title="Sign in with Google"
                      >
                        <span className="text-sm font-bold text-[#ea4335]">G</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Apple')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                        title="Sign in with Apple"
                      >
                        <span className="text-xs">🍎</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Facebook')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                        title="Sign in with Facebook"
                      >
                        <span className="text-xs font-bold text-[#1877f2]">f</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#7e2a3c] pt-2">
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthTab('register')}
                        className="font-bold text-[#9a0002] underline cursor-pointer"
                      >
                        Sign Up ♥
                      </button>
                    </p>
                  </div>
                </form>
              ) : (
                /* ================= TAB 2: REGISTER ================= */
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-w-sm mx-auto text-left">
                  {regError && (
                    <div className="p-2.5 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] text-xs font-semibold text-center animate-shake">
                      {regError}
                    </div>
                  )}

                  {/* Full Name */}
                  <div className="relative">
                    <User className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="Full Name"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                  </div>

                  {/* Email or Username */}
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Email or Username"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                  </div>

                  {/* Password */}
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#883144] hover:text-[#9a0002] cursor-pointer"
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Confirm Password */}
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showRegConfirm ? 'text' : 'password'}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Confirm Password"
                      required
                      className="w-full pl-10 pr-10 py-2.5 rounded-full bg-[#fffaf3] border border-[#e8c4c8] focus:border-[#9a0002] focus:ring-1 focus:ring-[#9a0002] outline-none text-xs sm:text-sm text-[#4a0717] placeholder:text-[#bda4a8] transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirm(!showRegConfirm)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#883144] hover:text-[#9a0002] cursor-pointer"
                    >
                      {showRegConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/25 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? 'Creating Account...' : 'Create Account ♥'}
                  </button>

                  {/* Social Register */}
                  <div className="pt-2 text-center space-y-2.5">
                    <span className="text-[10px] text-[#883144] block">or continue with</span>
                    <div className="flex items-center justify-center space-x-3">
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Google')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                      >
                        <span className="text-sm font-bold text-[#ea4335]">G</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Apple')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                      >
                        <span className="text-xs">🍎</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSocialAuth('Facebook')}
                        className="w-9 h-9 rounded-full bg-white border border-[#ebdcd0] hover:border-[#9a0002] flex items-center justify-center shadow-2xs hover:scale-110 transition-transform cursor-pointer"
                      >
                        <span className="text-xs font-bold text-[#1877f2]">f</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#7e2a3c] pt-2">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthTab('login')}
                        className="font-bold text-[#9a0002] underline cursor-pointer"
                      >
                        Login ♥
                      </button>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </section>
        )}

        {/* ================= 3 SIGNATURE EXPERIENCES (CLEAN - NO PRICES!) ================= */}
        <div className="w-full max-w-4xl mx-auto mt-4 sm:mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left animate-fadeIn">
          {/* Card 1: 3D Greeting Cards */}
          <div
            onClick={() => {
              try { soundEngine.playPop(); } catch (e) { }
              if (onStartCard) onStartCard();
              else if (onStartCreating) onStartCreating();
            }}
            className="p-3.5 sm:p-4 rounded-2xl bg-[#fffaf3] border border-[#f2c4cb] hover:border-[#9a0002] shadow-2xs hover:shadow-sm transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-8 h-8 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center text-base mb-2 group-hover:scale-110 transition-transform">
                🎀
              </div>
              <h3 className="font-display font-bold text-xs sm:text-sm text-[#4a0717]">
                3D Greeting Cards
              </h3>
              <p className="text-[10.5px] sm:text-[11px] text-[#7e2a3c] mt-0.5 leading-snug">
                Pop-up unboxing wonders with virtual wax seals to surprise & delight.
              </p>
            </div>
            <div className="pt-2 border-t border-[#f5e6e8] mt-2 flex items-center justify-between text-[10px] font-bold text-[#9a0002]">
              <span>Pop-Up Wonder</span>
              <span>Create Free →</span>
            </div>
          </div>

          {/* Card 2: Love Letters */}
          <div
            onClick={() => {
              try { soundEngine.playPop(); } catch (e) { }
              if (onStartLetter) onStartLetter();
              else if (onStartCreating) onStartCreating();
            }}
            className="p-3.5 sm:p-4 rounded-2xl bg-[#fffaf3] border border-[#f2c4cb] hover:border-[#9a0002] shadow-2xs hover:shadow-sm transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-8 h-8 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center text-base mb-2 group-hover:scale-110 transition-transform">
                💌
              </div>
              <h3 className="font-display font-bold text-xs sm:text-sm text-[#4a0717]">
                Love Letters
              </h3>
              <p className="text-[10.5px] sm:text-[11px] text-[#7e2a3c] mt-0.5 leading-snug">
                Custom heartfelt multi-page notes for anniversaries and special moments.
              </p>
            </div>
            <div className="pt-2 border-t border-[#f5e6e8] mt-2 flex items-center justify-between text-[10px] font-bold text-[#9a0002]">
              <span>Heartfelt Notes</span>
              <span>Write Free →</span>
            </div>
          </div>

          {/* Card 3: Animated Stories */}
          <div
            onClick={() => {
              try { soundEngine.playPop(); } catch (e) { }
              if (onOpenAnimated) onOpenAnimated();
              else if (onStartCreating) onStartCreating();
            }}
            className="p-3.5 sm:p-4 rounded-2xl bg-[#fffaf3] border border-[#f2c4cb] hover:border-[#9a0002] shadow-2xs hover:shadow-sm transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-8 h-8 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center text-base mb-2 group-hover:scale-110 transition-transform">
                🎬
              </div>
              <h3 className="font-display font-bold text-xs sm:text-sm text-[#4a0717] flex items-center space-x-1.5">
                <span>Animated Stories</span>
                <span className="text-[8.5px] px-1.5 py-0.2 rounded-full bg-[#9a0002] text-white">New</span>
              </h3>
              <p className="text-[10.5px] sm:text-[11px] text-[#7e2a3c] mt-0.5 leading-snug">
                Cinematic storybook letters with animated anime couples, rain & cafes.
              </p>
            </div>
            <div className="pt-2 border-t border-[#f5e6e8] mt-2 flex items-center justify-between text-[10px] font-bold text-[#9a0002]">
              <span>Cinematic Visuals</span>
              <span>Try Studio →</span>
            </div>
          </div>
        </div>
      </main>

      {/* ================= AUTHENTIC REFERENCE FOOTER (SEAMLESS GINGHAM & PUPPIES) ================= */}
      {/* Matches the reference image layout: Red/pink gingham tablecloth, puppies on left and right, cherries in center */}
      <footer className="w-full relative z-20 mt-6 sm:mt-8 select-none">
        {/* Left Puppy Mascot: Fluffy puppies with red gingham ribbon bow */}
        <div className="absolute left-2 sm:left-4 md:left-8 bottom-2 sm:bottom-2.5 w-14 sm:w-18 md:w-22 z-30 pointer-events-none">
          <img
            src="/auth/puppies_left.png"
            alt="Fluffy Khat puppies with ribbon"
            className="w-full h-auto drop-shadow-sm filter saturate-105"
          />
        </div>

        {/* Right Puppy Mascot: Golden puppy holding red rose in mouth */}
        <div className="absolute right-2 sm:right-4 md:right-8 bottom-2 sm:bottom-2.5 w-13 sm:w-16 md:w-20 z-30 pointer-events-none">
          <img
            src="/auth/puppy_right.png"
            alt="Puppy with red rose"
            className="w-full h-auto drop-shadow-sm filter saturate-105"
          />
        </div>

        {/* Center Cherries & Heart Ribbon doodle (between the puppies) */}
        <div className="w-full flex flex-col items-center justify-center pb-1.5 relative z-20">
          <div className="flex items-center space-x-1.5 text-[#9a0002] text-xs">
            <span>🍒</span>
            <span className="font-serif italic text-[11px] text-[#883144]">~ ♥ ~</span>
            <span>🍒</span>
          </div>
          <p className="font-serif italic text-[10px] sm:text-[11px] text-[#7e2a3c] mt-0.5">
            "Some feelings deserve their own little world."
          </p>
        </div>

        {/* Pink & Red Gingham Checkered Tablecloth Border (Matching Reference Exactly) */}
        <div
          className="w-full h-9 sm:h-10 relative flex items-center justify-center px-4 text-[9px] sm:text-[10px] text-[#6e0d25] font-serif italic tracking-wider shadow-inner"
          style={{
            backgroundImage: "radial-gradient(circle at 10px 0, transparent 8px, #e8a5af 9px), linear-gradient(45deg, #e8a5af 25%, #f7d6db 25%, #f7d6db 50%, #e8a5af 50%, #e8a5af 75%, #f7d6db 75%, #f7d6db 100%)",
            backgroundSize: "20px 20px"
          }}
        >
          <div className="bg-[#fffdf9]/90 px-3 py-0.5 rounded-full border border-[#f8c8ce] shadow-2xs text-[9.5px] font-bold text-[#9a0002]">
            Khat For You © 2026 • Crafted with love by Nirjari Purohit ♥
          </div>
        </div>
      </footer>
    </div>
  );
};
