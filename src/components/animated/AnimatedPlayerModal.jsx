import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Heart,
  Sparkles,
  Share2,
  Send,
  MessageCircle,
  Copy,
  Check,
  Smile,
  PartyPopper,
  Film,
  Lock,
  Clock
} from 'lucide-react';
import { useTimeline } from '../../hooks/useTimeline';
import { soundEngine } from '../../services/audioSynth';
import { triggerFX } from '../../services/fxEngine';
import { createSecureShareLink } from '../../services/shareService';
import { SceneVisualLayer } from '../scenes/SceneVisualLayer';
import { resolveFontFamily } from '../../data/templates';
import { AnimatedExportVideoModal } from './AnimatedExportVideoModal';
import { KhatPaymentModal } from '../KhatPaymentModal';
import {
  getItemPaymentStatus,
  PAYMENT_STATUS,
  PAYMENT_CONFIG,
  fetchServerPaymentStatus
} from '../../services/paymentService';
import { PreviewWatermark } from '../PreviewWatermark';
import { ProtectedPreviewContainer } from '../ProtectedPreviewContainer';

export const AnimatedPlayerModal = ({
  letter,
  isOpen = false,
  onClose,
  isSharedView = false
}) => {
  const [hasOpenedEnvelope, setHasOpenedEnvelope] = useState(!isSharedView ? false : false);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [copied, setCopied] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [showBlastDone, setShowBlastDone] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Dynamic payment verification state
  const [paymentStatus, setPaymentStatus] = useState(() => {
    if (letter?.isServerVerifiedPaid) return PAYMENT_STATUS.APPROVED;
    return getItemPaymentStatus(letter?.id);
  });
  const isApproved = letter?.isServerVerifiedPaid || paymentStatus === PAYMENT_STATUS.APPROVED;
  const isPending = paymentStatus === PAYMENT_STATUS.PENDING;

  useEffect(() => {
    const handlePaymentUpdate = () => {
      if (letter?.isServerVerifiedPaid) {
        setPaymentStatus(PAYMENT_STATUS.APPROVED);
      } else {
        setPaymentStatus(getItemPaymentStatus(letter?.id));
      }
    };
    window.addEventListener('khat:payment_updated', handlePaymentUpdate);
    return () => window.removeEventListener('khat:payment_updated', handlePaymentUpdate);
  }, [letter]);

  const scenes = letter?.scenes || [];

  const handleTimelineEnded = () => {
    // Ending scene: trigger Blast FX burst (cherries, hearts, confetti)
    triggerFX('hearts');
    setTimeout(() => {
      triggerFX('confetti');
    }, 400);
    setShowBlastDone(true);
  };

  const {
    currentTime,
    totalDuration,
    isPlaying,
    reducedMotion,
    currentScene,
    currentSceneIndex,
    sceneLocalTime,
    play,
    pause,
    togglePlay,
    restart,
    seek,
    nextScene,
    prevScene
  } = useTimeline(scenes, {
    initialPlay: false,
    loop: false,
    onEnded: handleTimelineEnded
  });

  // Handle Breaking Wax Seal and Opening Envelope
  const handleOpenEnvelope = () => {
    soundEngine.playEnvelopeOpen();
    triggerFX('sparkles');

    // Start background music
    if (letter.musicTrack) {
      setTimeout(() => {
        soundEngine.playTrack(letter.musicTrack);
        setIsPlayingMusic(true);
      }, 500);
    }

    setHasOpenedEnvelope(true);

    // After letter slides out, start playback
    setTimeout(() => {
      play();
    }, 900);
  };

  // Music toggle
  const handleToggleMusic = () => {
    if (isPlayingMusic) {
      soundEngine.stop();
      setIsPlayingMusic(false);
    } else {
      if (letter.musicTrack) {
        soundEngine.playTrack(letter.musicTrack);
        setIsPlayingMusic(true);
      }
    }
  };

  // Typewriter text generator
  const renderTypewriter = (text = '', delay = 0, duration = 1.8) => {
    if (sceneLocalTime < delay) return '';
    const progress = Math.min(1, Math.max(0, (sceneLocalTime - delay) / Math.max(0.1, duration)));
    const charCount = Math.floor(progress * text.length);
    return text.substring(0, charCount);
  };

  const handleCopyLink = async () => {
    if (!isApproved) {
      setShowPaymentModal(true);
      return;
    }
    try {
      const res = await createSecureShareLink(letter);
      if (res?.shareUrl) {
        navigator.clipboard.writeText(res.shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch (err) {
      setShowPaymentModal(true);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!isApproved) {
      setShowPaymentModal(true);
      return;
    }
    try {
      const res = await createSecureShareLink(letter);
      if (res?.shareUrl) {
        const text = encodeURIComponent(
          `${letter.senderName || 'Someone Special'} sent you a sweet animated storybook letter!\n\nOpen your letter here: ${res.shareUrl}`
        );
        window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
      }
    } catch (err) {
      setShowPaymentModal(true);
    }
  };

  const handleSendReaction = (emoji) => {
    soundEngine.playPop();
    triggerFX('hearts');
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    soundEngine.playPop();
    triggerFX('confetti');
    setReplySent(true);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      soundEngine.stop();
    };
  }, [onClose]);

  if (!isOpen) return null;

  // Transition variants based on scene.transition
  const transitionType = currentScene?.transition || 'fade';
  const getVariants = () => {
    if (reducedMotion) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 }
      };
    }
    switch (transitionType) {
      case 'slide':
        return {
          initial: { opacity: 0, x: 80 },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0, x: -80 }
        };
      case 'flip':
        return {
          initial: { opacity: 0, rotateY: 90 },
          animate: { opacity: 1, rotateY: 0 },
          exit: { opacity: 0, rotateY: -90 }
        };
      case 'zoom':
        return {
          initial: { opacity: 0, scale: 0.85 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 1.15 }
        };
      case 'fade':
      default:
        return {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 }
        };
    }
  };

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;
  const envStyle = letter.envelopeStyle || {};

  if (letter?.isLockedUnpaid) {
    return createPortal(
      <div className="fixed inset-0 z-[9999] overflow-y-auto bg-[#2b050e]/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-6 select-none animate-fadeIn">
        <div className="w-full max-w-md bg-[#fffdf9] rounded-3xl border-2 border-[#f8c8ce] shadow-2xl p-6 sm:p-8 text-center space-y-5 animate-scaleUp">
          <div className="w-16 h-16 rounded-full bg-[#fdeaea] border-2 border-[#9a0002] text-[#9a0002] flex items-center justify-center mx-auto shadow-lg">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#fdeaea] text-[#9a0002] text-[11px] font-bold">
              Khat For You · Animated Story Locked
            </span>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#4a0717]">
              Animated Storybook Delivery
            </h2>
            <p className="text-xs text-[#883144] leading-relaxed">
              This animated story was created with care, but public viewing requires payment confirmation.
            </p>
          </div>

          <div className="p-3.5 bg-[#faf4ec] rounded-2xl border border-[#ebdcd0] text-left text-xs space-y-2">
            <div className="flex items-center space-x-2 text-[#9a0002] font-bold">
              <Clock className="w-4 h-4" />
              <span>Payment Not Yet Verified</span>
            </div>
            <p className="text-[11px] text-[#4a0717] leading-relaxed">
              If you are the recipient, please let the sender know their animated story is waiting to be unlocked. If you are the creator, please complete verification in your editor.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <button
              onClick={() => {
                if (onClose) onClose();
                else window.location.href = '/';
              }}
              className="flex-1 py-2.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] text-[#6e0d25] font-bold text-xs transition-all cursor-pointer"
            >
              Back to Home
            </button>
            <button
              onClick={() => {
                window.location.href = '/#tab=animated-letters';
              }}
              className="flex-1 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Create Animated Story
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto bg-[#2b050e]/95 backdrop-blur-xl flex flex-col items-center justify-between p-3 sm:p-6 select-none animate-fadeIn">
      {/* Floating Sticky Top-Left "Back to Editor" Button */}
      <div className="fixed top-3 left-3 sm:top-5 sm:left-5 z-[10000]">
        <button
          onClick={onClose}
          className="flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#fffdf9] hover:bg-[#fdeaea] text-[#6e0d25] hover:text-[#9a0002] font-bold text-xs sm:text-sm shadow-2xl border-2 border-[#f8c8ce] transition-all active:scale-95 group cursor-pointer"
          title="Back to Editor (or press Esc)"
        >
          <ArrowLeft className="w-4 h-4 text-[#9a0002] group-hover:-translate-x-1 transition-transform" />
          <span className="font-display font-bold hidden sm:inline">Back to Editor</span>
          <span className="font-display font-bold sm:hidden">Back</span>
        </button>
      </div>

      {/* Floating Sticky Top-Right "Exit Preview" Button */}
      <div className="fixed top-3 right-3 sm:top-5 sm:right-5 z-[10000]">
        <button
          onClick={onClose}
          className="flex items-center space-x-1 sm:space-x-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#6e0d25] hover:bg-[#881030] text-white font-bold text-xs sm:text-sm shadow-2xl border-2 border-[#f8c8ce]/40 transition-all active:scale-95 cursor-pointer"
          title="Exit Preview (or press Esc)"
        >
          <span className="font-display font-bold hidden sm:inline">Exit Preview</span>
          <span className="font-display font-bold sm:hidden">Exit</span>
          <X className="w-4 h-4 text-[#f8c8ce]" />
        </button>
      </div>

      {/* Unpaid / Pending Floating Banner (Top Center) */}
      {!isApproved && (
        <div className="fixed top-13 sm:top-3 left-1/2 -translate-x-1/2 z-[10000] max-w-sm sm:max-w-md w-full px-3">
          <div className="flex items-center justify-between px-3.5 py-1.5 rounded-full bg-[#2b050e]/90 backdrop-blur-md border border-[#f8c8ce]/50 text-white shadow-xl text-xs">
            <div className="flex items-center space-x-1.5">
              {isPending ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  <span className="font-medium text-amber-200">Verification in progress</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5 text-pink-300" />
                  <span className="font-medium text-pink-100">Unpaid Preview · Watermarked</span>
                </>
              )}
            </div>

            <button
              onClick={() => setShowPaymentModal(true)}
              className="px-3 py-1 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-[11px] shadow-sm transition-all active:scale-95 flex items-center space-x-1 cursor-pointer"
            >
              <span>{isPending ? 'View Status' : 'Unlock Story'}</span>
              <Sparkles className="w-3 h-3 text-pink-200" />
            </button>
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between z-20 pt-24 sm:pt-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-[#fffdf9] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-[#9a0002]" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest text-[#f8c8ce] font-bold">
              Animated Story Letter
            </span>
            <p className="text-sm font-bold text-white font-display">
              {letter.title || 'A Sweet Story'}
            </p>
          </div>
        </div>

        {/* Top Right Controls */}
        <div className="flex items-center space-x-2">
          {hasOpenedEnvelope && (
            <button
              onClick={handleToggleMusic}
              className={`p-2 rounded-full border transition-all ${
                isPlayingMusic
                  ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-md shadow-[#9a0002]/30'
                  : 'bg-[#fffdf9]/20 text-[#f8c8ce] border-white/20'
              }`}
              title="Toggle Music"
            >
              {isPlayingMusic ? <Volume2 className="w-4 h-4 animate-bounce" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={() => {
              if (!isApproved) {
                setShowPaymentModal(true);
                return;
              }
              setShowExportModal(true);
            }}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer"
            title="Export Video or GIF"
          >
            <Film className="w-3.5 h-3.5 text-[#f8c8ce]" />
            <span className="hidden sm:inline">Export 🎬</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all"
            title="Copy Secret Link"
          >
            {copied ? <Check className="w-4 h-4 text-pink-300" /> : <Share2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md transition-all active:scale-95"
            title="Exit Preview (Esc)"
          >
            <span>Exit</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Center Stage */}
      <div className="w-full flex-1 flex flex-col items-center justify-center my-2 sm:my-3 z-10">
        {!hasOpenedEnvelope ? (
          /* ================= UNOPENED ENVELOPE STAGE ================= */
          <ProtectedPreviewContainer
            isProtected={!isApproved}
            className="flex flex-col items-center justify-center animate-scaleUp text-center space-y-6"
          >
            <div className="space-y-1.5">
              <span className="inline-block px-4 py-1.5 rounded-full bg-[#fdeaea] text-[#9a0002] text-xs font-bold shadow-md">
                {envStyle.openWhenTag || 'Open when you miss me'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-white">
                For {letter.recipientName || 'You'}
              </h2>
              <p className="text-sm text-[#f8c8ce] font-handwritten text-xl">
                Break the wax seal to unfold the story
              </p>
            </div>

            {/* Vintage Envelope */}
            <div className="relative">
              <div
                className="envelope-wrapper flex items-center justify-center relative shadow-2xl"
                onClick={handleOpenEnvelope}
              >
                <div className="envelope-flap" />

                {/* Realistic Monogram Wax Seal */}
                <div
                  className="wax-seal"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, #c81e3b, ${envStyle.waxColor || '#6e0d25'})`
                  }}
                >
                  {envStyle.sealEmoji ? (
                    <span className="text-2xl">{envStyle.sealEmoji}</span>
                  ) : (
                    <span className="text-xl font-serif text-[#fff0f2] font-bold">K</span>
                  )}
                </div>

                {/* Postmark Stamp on envelope body */}
                <div className="absolute bottom-5 right-5 postmark-stamp text-[10px]">
                  <span>KHAT POST</span>
                  <span>• AIRMAIL •</span>
                </div>

                <div className="absolute bottom-5 left-5 text-[11px] font-handwritten text-[#6e0d25] font-bold">
                  From: {letter.senderName || 'Someone Special'}
                </div>
              </div>

              {/* Watermark overlay on unopened envelope if unpaid */}
              {!isApproved && (
                <PreviewWatermark
                  itemType="animated"
                  showCenterBadge={false}
                />
              )}
            </div>

            {/* Direct Back to Editor Button below envelope */}
            <button
              onClick={onClose}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-[#f8c8ce] hover:text-white text-xs font-bold transition-all active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Editor</span>
            </button>
          </ProtectedPreviewContainer>
        ) : (
          /* ================= ANIMATED TIMELINE PLAYER STAGE ================= */
          <ProtectedPreviewContainer
            isProtected={!isApproved}
            className="flex flex-col items-center space-y-3 w-full"
          >
            {/* Storybook Canvas Screen (Matches Editor Canvas dimensions & aspect-ratio 1:1) */}
            <div
              className="relative w-[min(340px,calc(100vw-24px))] sm:w-[380px] md:w-[420px] aspect-[420/580] max-h-[calc(100vh-170px)] rounded-3xl overflow-hidden shadow-2xl border-4 border-[#fffdf9]/90 bg-[#fffdf9] select-none"
              style={{ aspectRatio: '420 / 580' }}
            >
              <AnimatePresence mode="wait">
                {currentScene && (
                  <motion.div
                    key={currentScene.id || currentSceneIndex}
                    variants={getVariants()}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={{ duration: 0.65, ease: 'easeInOut' }}
                    className="absolute inset-0 w-full h-full overflow-hidden"
                    style={{
                      background: currentScene.background?.gradient || 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)'
                    }}
                  >
                    {/* Background Pattern */}
                    <div
                      className={`absolute inset-0 pointer-events-none opacity-25 z-0 ${
                        currentScene.background?.pattern === 'gingham-red'
                          ? 'bg-gingham-red'
                          : currentScene.background?.pattern === 'gingham-vanilla'
                          ? 'bg-gingham-vanilla'
                          : 'bg-gingham-pink'
                      }`}
                    />

                    {/* Illustrated Animated Scene Visual Layer */}
                    <SceneVisualLayer
                      visual={currentScene?.visual}
                      isPlaying={isPlaying}
                      sceneLocalTime={sceneLocalTime}
                      reducedMotion={reducedMotion}
                    />

                    {/* Scallop Frame Border */}
                    <div className="absolute inset-3 rounded-2xl border-2 border-dashed border-[#f8c8ce]/70 pointer-events-none z-10" />

                    {/* Scene Tag Top Right Overlay Badge */}
                    <div className="absolute top-3 left-3 right-3 z-30 flex justify-between items-center text-xs pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-[#fffdf9]/90 border border-[#f8c8ce] font-handwritten text-[#9a0002] font-bold text-sm shadow-xs">
                        {currentScene.title || `Scene ${currentSceneIndex + 1}`}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#fffdf9]/80 text-[#883144] font-mono text-[10px]">
                        {currentSceneIndex + 1} / {scenes.length}
                      </span>
                    </div>

                    {/* Scene Elements Layer - Exact 1:1 coordinate matching with Editor */}
                    <div className="absolute inset-0 w-full h-full pointer-events-none z-20">
                      {(currentScene.elements || []).map((el) => {
                        const anim = el.animation || { name: 'fadeIn', delay: 0.2, duration: 1.0, loop: false };
                        const isVisible = sceneLocalTime >= (anim.delay || 0);

                        let loopClass = '';
                        if (anim.loop || anim.name === 'float') loopClass = 'anim-loop-float';
                        else if (anim.name === 'wiggle') loopClass = 'anim-loop-wiggle';
                        else if (anim.name === 'sparkle') loopClass = 'anim-loop-sparkle';

                        return (
                          <div
                            key={el.id}
                            className={`absolute transition-opacity duration-300 pointer-events-auto ${loopClass}`}
                            style={{
                              left: `${el.x || 50}%`,
                              top: `${el.y || 50}%`,
                              maxWidth: '360px',
                              width: el.width ? `${el.width}px` : 'fit-content',
                              transform: `translate(-50%, -50%) rotate(${el.rotation || 0}deg)`,
                              opacity: isVisible ? 1 : 0
                            }}
                          >
                            {el.type === 'text' && (
                              <div
                                style={{
                                  fontFamily: resolveFontFamily(el.fontFamily),
                                  fontSize: `${el.fontSize || 18}px`,
                                  color: el.color || '#4a0717',
                                  textAlign: el.textAlign || 'center',
                                  fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                                  fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal'),
                                  lineHeight: 1.35
                                }}
                                className={`relative px-2 py-1 break-words transition-all ${
                                  el.bubbleStyle === 'speech'
                                    ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-2xl shadow-md p-2.5 backdrop-blur-xs'
                                    : el.bubbleStyle === 'heart'
                                    ? 'bg-[#fdeaea] border-2 border-[#e11d48] text-[#9a0002] rounded-2xl shadow-md p-2.5'
                                    : el.bubbleStyle === 'thought'
                                    ? 'bg-[#fffdf9] border-2 border-[#6e0d25] rounded-3xl shadow-md p-2.5'
                                    : 'bg-transparent border-0 shadow-none'
                                }`}
                              >
                                {/* Optional Pointer Tail if styled as speech/dialogue bubble */}
                                {el.bubbleStyle === 'speech' && (
                                  <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fffdf9] border-[#6e0d25]" />
                                )}
                                {el.bubbleStyle === 'heart' && (
                                  <>
                                    <span className="absolute -top-2.5 -right-2 text-xs select-none">💖</span>
                                    <div className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 bg-[#fdeaea] border-[#e11d48]" />
                                  </>
                                )}
                                {el.bubbleStyle === 'thought' && (
                                  <div className="absolute left-1/2 -bottom-3 -translate-x-1/2 flex flex-col items-center space-y-0.5">
                                    <div className="w-2 h-2 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#fffdf9] border-2 border-[#6e0d25]" />
                                  </div>
                                )}

                                <p
                                  className="whitespace-pre-wrap break-words min-w-[40px] max-w-[340px]"
                                  style={{
                                    textAlign: el.textAlign || 'center',
                                    fontWeight: el.fontWeight || (el.bold ? 'bold' : 'normal'),
                                    fontStyle: el.fontStyle || (el.italic ? 'italic' : 'normal')
                                  }}
                                >
                                  {anim.name === 'typewriter'
                                    ? renderTypewriter(el.content, anim.delay || 0, anim.duration || 1.8)
                                    : el.content}
                                </p>
                              </div>
                            )}

                            {el.type === 'sticker' && (
                              <div className="flex items-center justify-center p-1">
                                <span
                                  className="select-none leading-none drop-shadow-md"
                                  style={{ fontSize: `${el.fontSize || 48}px` }}
                                >
                                  {el.content || ''}
                                </span>
                              </div>
                            )}

                            {el.type === 'image' && (
                              <div className="p-2 rounded-2xl bg-[#fffdf9] border-2 border-[#f8c8ce] shadow-md flex flex-col items-center w-full h-full">
                                <img
                                  src={el.content}
                                  alt="Photo"
                                  className="w-full h-full rounded-xl object-cover"
                                  draggable={false}
                                />
                                {el.caption && (
                                  <p className="font-handwritten text-xs text-[#9a0002] font-bold mt-1 text-center truncate w-full">
                                    {el.caption}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Anti-Crop Repeating Watermark Overlay across Storybook Canvas */}
              {!isApproved && (
                <PreviewWatermark
                  itemType="animated"
                  showCenterBadge={true}
                  className="rounded-3xl"
                />
              )}
            </div>

            {/* Bottom Playback Bar Controls */}
            <div className="w-[340px] sm:w-[380px] md:w-[420px] bg-[#fffdf9]/95 backdrop-blur-md rounded-2xl border border-[#ebdcd0] p-3 shadow-lg space-y-2">
              {/* Progress Slider */}
              <div className="relative w-full h-2 bg-[#ebdcd0] rounded-full overflow-hidden cursor-pointer"
                   onClick={(e) => {
                     const rect = e.currentTarget.getBoundingClientRect();
                     const clickPct = (e.clientX - rect.left) / rect.width;
                     seek(clickPct * totalDuration);
                   }}>
                <div
                  className="h-full bg-[#9a0002] rounded-full transition-all duration-75"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  {/* Direct Exit Button right in the playback bar */}
                  <button
                    onClick={onClose}
                    className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] text-[#9a0002] font-bold text-xs border border-[#f8c8ce] transition-all active:scale-95 shadow-xs mr-1"
                    title="Exit Preview to Editor (Esc)"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Exit</span>
                  </button>

                  <button
                    onClick={prevScene}
                    className="p-1.5 rounded-full hover:bg-[#faf4ec] text-[#6e0d25]"
                    title="Previous Scene"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <button
                    onClick={togglePlay}
                    className="p-2 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white shadow-sm transition-transform active:scale-95"
                    title={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  </button>

                  <button
                    onClick={nextScene}
                    className="p-1.5 rounded-full hover:bg-[#faf4ec] text-[#6e0d25]"
                    title="Next Scene"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={restart}
                    className="p-1.5 rounded-full hover:bg-[#faf4ec] text-[#6e0d25]"
                    title="Replay from Beginning"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center space-x-2 text-xs font-mono font-bold text-[#4a0717]">
                  <span>{currentTime.toFixed(1)}s</span>
                  <span className="text-[#883144]">/</span>
                  <span>{totalDuration.toFixed(1)}s</span>
                </div>
              </div>
            </div>

            {/* Ending Reaction & Pen-Pal Bar */}
            {showBlastDone && (
              <div className="w-[340px] sm:w-[380px] md:w-[420px] bg-[#fffdf9] p-4 rounded-2xl border border-[#f8c8ce] shadow-xl text-center space-y-3 animate-fadeIn">
                <p className="font-display font-bold text-sm text-[#4a0717]">
                  The end of this sweet story, but just the beginning of ours
                </p>

                {/* Reaction Buttons */}
                <div className="flex items-center justify-center space-x-2">
                  {[
                    { id: 'love', label: 'Love', icon: Heart, fx: 'hearts' },
                    { id: 'celebrate', label: 'Celebrate', icon: PartyPopper, fx: 'confetti' },
                    { id: 'sweet', label: 'Sweet', icon: Smile, fx: 'sparkles' },
                    { id: 'magic', label: 'Magic', icon: Sparkles, fx: 'sparkles' }
                  ].map((r) => {
                    const IconComp = r.icon;
                    return (
                      <button
                        key={r.id}
                        onClick={() => {
                          handleSendReaction(r.label);
                          triggerFX(r.fx);
                        }}
                        className="flex items-center space-x-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#9a0002] bg-[#fdeaea] hover:bg-[#fad4dc] transition-all active:scale-95"
                      >
                        <IconComp className="w-3.5 h-3.5" />
                        <span>{r.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* WhatsApp & Copy Link */}
                <div className="flex items-center justify-center space-x-2 pt-2 border-t border-[#ebdcd0]">
                  <button
                    onClick={handleWhatsAppShare}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#e8f7ee] hover:bg-[#d4f0df] text-[#166534] text-xs font-bold border border-[#a3e3ba]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Share on WhatsApp</span>
                  </button>
                  <button
                    onClick={handleCopyLink}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] text-[#9a0002] text-xs font-bold border border-[#f8c8ce]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copied ? 'Copied Link!' : 'Copy Link'}</span>
                  </button>
                </div>
              </div>
            )}
          </ProtectedPreviewContainer>
        )}
      </div>

      {showExportModal && (
        <AnimatedExportVideoModal
          letter={letter}
          activeSceneIndex={currentSceneIndex}
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
        />
      )}

      <KhatPaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        itemId={letter?.id}
        cardData={letter}
        itemType="animated"
        title="Unlock & Share Animated Story"
        onSuccess={async () => {
          try {
            const res = await createSecureShareLink(letter);
            if (res?.shareUrl) {
              navigator.clipboard.writeText(res.shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2200);
            }
          } catch (err) {
            console.warn('Share link notice:', err.message);
          }
        }}
      />
    </div>,
    document.body
  );
};
