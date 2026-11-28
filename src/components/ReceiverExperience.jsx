import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  Heart,
  Volume2,
  VolumeX,
  X,
  RotateCcw,
  Send,
  PartyPopper,
  Flame,
  Laugh,
  Smile,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Lock,
  Clock
} from 'lucide-react';
import { soundEngine } from '../services/audioSynth';
import { triggerFX } from '../services/fxEngine';
import { CardStage } from './CardStage';
import { PreviewWatermark } from './PreviewWatermark';
import { ProtectedPreviewContainer } from './ProtectedPreviewContainer';
import { KhatPaymentModal } from './KhatPaymentModal';
import { getItemPaymentStatus, PAYMENT_STATUS, PAYMENT_CONFIG } from '../services/paymentService';

export const ReceiverExperience = ({
  card,
  onClose,
  isSharedView = false,
  onStartOwnCard
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activePage, setActivePage] = useState('front');
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [customReply, setCustomReply] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Determine payment approval status
  const [paymentStatus, setPaymentStatus] = useState(() => {
    if (card?.isServerVerifiedPaid) return PAYMENT_STATUS.APPROVED;
    return getItemPaymentStatus(card?.id);
  });

  const isApproved = card?.isServerVerifiedPaid || paymentStatus === PAYMENT_STATUS.APPROVED;
  const isPending = paymentStatus === PAYMENT_STATUS.PENDING;
  const isUnpaid = !isApproved && !isPending;

  const isLetter = card?.cardType === 'letter';
  const price = isLetter ? PAYMENT_CONFIG.pricing.letter : PAYMENT_CONFIG.pricing.card;

  // React to cross-component payment status updates
  useEffect(() => {
    const handlePaymentUpdate = () => {
      if (card?.isServerVerifiedPaid) {
        setPaymentStatus(PAYMENT_STATUS.APPROVED);
      } else {
        setPaymentStatus(getItemPaymentStatus(card?.id));
      }
    };
    window.addEventListener('khat:payment_updated', handlePaymentUpdate);
    return () => window.removeEventListener('khat:payment_updated', handlePaymentUpdate);
  }, [card]);

  const handleOpenEnvelope = () => {
    soundEngine.playEnvelopeOpen();
    setIsOpen(true);
    triggerFX(card.activeFX || 'confetti');

    // Start background music
    setTimeout(() => {
      if (card.musicTrack) {
        soundEngine.playTrack(card.musicTrack);
        setIsPlayingMusic(true);
      }
    }, 600);
  };

  const handleToggleMusic = () => {
    if (isPlayingMusic) {
      soundEngine.stop();
      setIsPlayingMusic(false);
    } else {
      if (card.musicTrack) {
        soundEngine.playTrack(card.musicTrack);
        setIsPlayingMusic(true);
      }
    }
  };

  const handleSendReaction = (emoji) => {
    soundEngine.playPop();
    triggerFX('hearts');
    setReactions((prev) => [...prev, { id: Date.now(), emoji }]);
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!customReply.trim()) return;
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

  // If this creation is locked because it is unpaid on the server
  if (card?.isLockedUnpaid) {
    return createPortal(
      <div className="fixed inset-0 z-[9999] overflow-y-auto bg-[#2b050e]/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 sm:p-6 select-none animate-fadeIn">
        <div className="w-full max-w-md bg-[#fffdf9] rounded-3xl border-2 border-[#f8c8ce] shadow-2xl p-6 sm:p-8 text-center space-y-5 animate-scaleUp">
          <div className="w-16 h-16 rounded-full bg-[#fdeaea] border-2 border-[#9a0002] text-[#9a0002] flex items-center justify-center mx-auto shadow-lg">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-[#fdeaea] text-[#9a0002] text-[11px] font-bold">
              Khat For You · Access Locked
            </span>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[#4a0717]">
              Special Delivery for {card.recipientName || 'You'}
            </h2>
            <p className="text-xs text-[#883144] leading-relaxed">
              This lovely Khat was created with care, but public viewing requires verified payment.
            </p>
          </div>

          <div className="p-3.5 bg-[#faf4ec] rounded-2xl border border-[#ebdcd0] text-left text-xs space-y-2">
            <div className="flex items-center space-x-2 text-[#9a0002] font-bold">
              <Clock className="w-4 h-4" />
              <span>Payment Not Yet Verified</span>
            </div>
            <p className="text-[11px] text-[#4a0717] leading-relaxed">
              If you are the recipient, please ask the creator to unlock this Khat. If you are the creator, please complete verification in your editor.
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
                if (onStartOwnCard) onStartOwnCard();
                else window.location.href = '/#tab=create';
              }}
              className="flex-1 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Create Your Own Khat
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto bg-[#3b0914]/85 backdrop-blur-xl flex flex-col items-center justify-between p-3 sm:p-6 select-none animate-fadeIn">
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
              <span>{isPending ? 'View Status' : 'Unlock Card'}</span>
              <Sparkles className="w-3 h-3 text-pink-200" />
            </button>
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between z-20 pt-24 sm:pt-0">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-[#fffdf9] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-[#9a0002]" />
          </div>
          <div>
            <span className="text-xs uppercase tracking-widest text-[#f8c8ce] font-bold">
              Special Delivery
            </span>
            <p className="text-sm font-bold text-white font-display">
              For {card.recipientName || 'You'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {isOpen && (
            <button
              onClick={handleToggleMusic}
              className={`p-2 rounded-full border transition-all ${
                isPlayingMusic
                  ? 'bg-[#9a0002] text-white border-[#9a0002]'
                  : 'bg-[#fffdf9]/20 text-[#f8c8ce] border-white/20'
              }`}
              title="Toggle Music"
            >
              {isPlayingMusic ? <Volume2 className="w-4 h-4 animate-bounce" /> : <VolumeX className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={onClose}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
            title="Exit Preview (Esc)"
          >
            <span>Exit</span>
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Experience Arena with Scoped Anti-Copy Protection Container */}
      <div className="w-full flex-1 flex flex-col items-center justify-center my-6 z-10">
        {!isOpen ? (
          /* ================= UNOPENED ENVELOPE STAGE ================= */
          <ProtectedPreviewContainer
            isProtected={!isApproved}
            className="flex flex-col items-center justify-center animate-scaleUp text-center space-y-8"
          >
            <div className="space-y-2">
              <span className="inline-block px-4 py-1.5 rounded-full bg-[#fdeaea] text-[#9a0002] text-xs font-bold shadow-md">
                You Received a Sweet Card!
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold font-display text-white">
                From {card.senderName || 'Someone Special'}
              </h2>
              <p className="text-sm text-[#f8c8ce] font-handwritten text-xl">
                Break the wax seal to open
              </p>
            </div>

            {/* Vintage Envelope (Protected with Watermark overlay if unpaid) */}
            <div className="relative">
              <div
                className="envelope-wrapper flex items-center justify-center relative cursor-pointer"
                onClick={handleOpenEnvelope}
              >
                <div className="envelope-flap" />

                {/* Realistic Monogram Wax Seal */}
                <div
                  className="wax-seal"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenEnvelope();
                  }}
                >
                  <span className="text-xl font-serif text-[#fff0f2] font-bold">K</span>
                </div>

                {/* Envelope Body Stamp */}
                <div className="absolute bottom-4 left-6 text-left">
                  <p className="text-[11px] font-bold text-[#6e0d25] font-serif">
                    To: {card.recipientName || 'You'}
                  </p>
                  <p className="text-[9px] text-[#883144]">Handcrafted with love</p>
                </div>

                <div className="absolute top-4 right-6 text-[10px] font-bold text-[#6e0d25] border border-[#6e0d25]/40 px-2 py-0.5 rounded">
                  AIRMAIL
                </div>
              </div>

              {/* Watermark overlay on unopened envelope if unpaid */}
              {!isApproved && (
                <PreviewWatermark
                  itemType={card.cardType === 'letter' ? 'letter' : 'card'}
                  showCenterBadge={false}
                />
              )}
            </div>

            <button
              onClick={handleOpenEnvelope}
              className="px-8 py-3.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-sm shadow-xl shadow-[#9a0002]/40 transition-all hover:scale-105 active:scale-95 flex items-center space-x-2 cursor-pointer"
            >
              <span>Open My Letter</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </ProtectedPreviewContainer>
        ) : (
          /* ================= OPENED 3D CARD STAGE ================= */
          <ProtectedPreviewContainer
            isProtected={!isApproved}
            className="flex flex-col items-center justify-center w-full max-w-2xl animate-scaleUp relative"
          >
            <div className="relative w-full flex flex-col items-center">
              <CardStage
                card={card}
                activePage={activePage}
                onChangePage={setActivePage}
                selectedElementId={null}
                onSelectElement={() => {}}
                onUpdateElement={() => {}}
                onDuplicateElement={() => {}}
                onDeleteElement={() => {}}
                onReorderElement={() => {}}
                onClearPage={() => {}}
                onTriggerFX={(fx) => triggerFX(fx || 'confetti')}
              />

              {/* Anti-Crop Repeating Watermark Overlay across Card Canvas */}
              {!isApproved && (
                <PreviewWatermark
                  itemType={card.cardType === 'letter' ? 'letter' : 'card'}
                  showCenterBadge={true}
                  className="rounded-2xl"
                />
              )}
            </div>
          </ProtectedPreviewContainer>
        )}
      </div>

      {/* Bottom Floating Reactions & CTAs */}
      {isOpen && (
        <div className="w-full max-w-xl flex flex-col items-center space-y-3 z-20">
          {/* Reaction Buttons */}
          <div className="flex items-center space-x-2 bg-[#fffdf9] px-4 py-2 rounded-full border border-[#ebdcd0] shadow-lg">
            <span className="text-xs font-bold text-[#6e0d25] mr-1 hidden sm:inline">
              React:
            </span>
            {[
              { id: 'love', label: 'Love', icon: Heart, fx: 'hearts' },
              { id: 'celebrate', label: 'Celebrate', icon: PartyPopper, fx: 'confetti' },
              { id: 'smile', label: 'Sweet', icon: Smile, fx: 'sparkles' },
              { id: 'sparkle', label: 'Magic', icon: Sparkles, fx: 'sparkles' }
            ].map((r) => {
              const IconComp = r.icon;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    handleSendReaction(r.label);
                    triggerFX(r.fx);
                  }}
                  className="flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold text-[#9a0002] bg-[#fdeaea] hover:bg-[#fad4dc] transition-all active:scale-95 cursor-pointer"
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{r.label}</span>
                </button>
              );
            })}
          </div>

          {isSharedView && (
            <button
              onClick={onStartOwnCard}
              className="px-6 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer"
            >
              <span>Create Your Own Sweet Card for Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Payment Unlock Modal */}
      {showPaymentModal && (
        <KhatPaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          itemId={card?.id}
          cardData={card}
          itemType={card?.cardType === 'letter' ? 'letter' : 'card'}
          title={`Unlock ${card?.cardType === 'letter' ? 'Heartfelt Letter' : '3D Greeting Card'}`}
          onSuccess={() => setPaymentStatus(PAYMENT_STATUS.APPROVED)}
        />
      )}
    </div>,
    document.body
  );
};
