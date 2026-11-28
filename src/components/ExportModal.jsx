import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Share2,
  MessageCircle,
  FolderHeart,
  Sparkles,
  Lock,
  Clock,
  ShieldCheck,
  Eye
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { createSecureShareLink, saveToLocalCollection, fetchServerViewStats } from '../services/shareService';
import {
  getItemPaymentStatus,
  PAYMENT_STATUS,
  PAYMENT_CONFIG,
  getRecordForItem,
  fetchServerPaymentStatus
} from '../services/paymentService';
import { KhatPaymentModal } from './KhatPaymentModal';

/**
 * ============================================================================
 * ASSET EXPORT & LINK GENERATION SECURITY NOTE:
 * ============================================================================
 * Requirement 5 & 7:
 * - Unpaid users must NOT be exposed to original pristine assets or downloadable files.
 * - Shareable unboxing links are generated ONLY upon payment approval on server.
 * ============================================================================
 */
export const ExportModal = ({
  card,
  onClose,
  onCardSaved,
  currentUser = null
}) => {
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [shareableURL, setShareableURL] = useState('');
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);

  // Dynamic payment verification state
  const [paymentStatus, setPaymentStatus] = useState(() => {
    return getItemPaymentStatus(card?.id);
  });

  const isApproved = paymentStatus === PAYMENT_STATUS.APPROVED;
  const isPending = paymentStatus === PAYMENT_STATUS.PENDING;

  // React to cross-component payment status updates in real-time
  useEffect(() => {
    const handlePaymentUpdate = () => {
      setPaymentStatus(getItemPaymentStatus(card?.id));
    };
    window.addEventListener('khat:payment_updated', handlePaymentUpdate);
    return () => window.removeEventListener('khat:payment_updated', handlePaymentUpdate);
  }, [card]);

  // Check server payment status on mount
  useEffect(() => {
    if (card?.id) {
      fetchServerPaymentStatus(card.id).then(status => {
        setPaymentStatus(status);
      });
    }
  }, [card?.id]);

  const price = card?.cardType === 'letter' ? PAYMENT_CONFIG.pricing.letter : PAYMENT_CONFIG.pricing.card;
  const itemType = card?.cardType === 'letter' ? 'letter' : 'card';

  // Generate server-backed shareable link ONLY after payment approval
  const [viewCount, setViewCount] = useState(0);

  useEffect(() => {
    if (card?.id) {
      fetchServerViewStats(card.id).then((res) => {
        if (res && typeof res.views === 'number') {
          setViewCount(res.views);
        }
      });
    }
  }, [card?.id, isApproved]);

  useEffect(() => {
    if (isApproved && card?.id) {
      setIsGeneratingLink(true);
      createSecureShareLink(card)
        .then((res) => {
          if (res?.shareUrl) setShareableURL(res.shareUrl);
        })
        .catch((err) => {
          console.warn('Server share link notice:', err.message);
        })
        .finally(() => setIsGeneratingLink(false));
    } else {
      setShareableURL('');
    }
  }, [isApproved, card]);

  const handleCopyLink = async () => {
    if (!isApproved) {
      setShowPaymentModal(true);
      return;
    }
    let url = shareableURL;
    if (!url) {
      try {
        setIsGeneratingLink(true);
        const res = await createSecureShareLink(card);
        url = res.shareUrl;
        setShareableURL(url);
      } catch (err) {
        console.error('Failed to generate share link:', err);
        return;
      } finally {
        setIsGeneratingLink(false);
      }
    }
    if (url) {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShareWhatsApp = async () => {
    if (!isApproved) {
      setShowPaymentModal(true);
      return;
    }
    let url = shareableURL;
    if (!url) {
      try {
        setIsGeneratingLink(true);
        const res = await createSecureShareLink(card);
        url = res.shareUrl;
        setShareableURL(url);
      } catch (err) {
        console.error('Failed to generate share link:', err);
        return;
      } finally {
        setIsGeneratingLink(false);
      }
    }
    if (url) {
      const text = encodeURIComponent(
        `${card.senderName || 'Someone'} sent you a sweet greeting card!\n\nOpen your sweet letter here: ${url}`
      );
      window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
    }
  };

  const handleDownloadPNG = async () => {
    if (!isApproved) {
      setShowPaymentModal(true);
      return;
    }
    const node = document.getElementById('aura-card-element');
    if (!node) return;

    try {
      setIsDownloading(true);
      const dataUrl = await toPng(node, {
        quality: 0.95,
        cacheBust: true,
        pixelRatio: 2
      });

      const link = document.createElement('a');
      link.download = `Sweet_Card_${card.recipientName || 'Letter'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSaveToCollection = () => {
    const ok = saveToLocalCollection(card);
    if (ok) {
      setSavedSuccess(true);
      if (onCardSaved) onCardSaved();
      setTimeout(() => setSavedSuccess(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-lg cream-card p-6 sm:p-7 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Title */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-sm">
            <Share2 className="w-5 h-5 text-[#9a0002]" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-[#4a0717]">Share & Send Sweet Letter</h3>
            <p className="text-xs text-[#883144]">Deliver your personalized card to someone special</p>
          </div>
        </div>

        {!isApproved ? (
          /* ================= LOCKED / PENDING STATE ================= */
          <div className="space-y-4 mb-6">
            {isPending ? (
              /* Pending Verification Card */
              <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fde047] text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center mx-auto shadow-sm animate-pulse">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-bold">
                    <span>Payment Verification Pending</span>
                  </div>
                  <h4 className="text-base font-bold font-display text-[#4a0717]">
                    UTR Submitted for Review
                  </h4>
                  <p className="text-xs text-[#883144] leading-relaxed">
                    Payment reference is under manual verification.
                    Once approved, your secret unboxing link and pristine PNG download will unlock automatically.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="w-full py-2.5 px-4 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] text-[#6e0d25] font-bold text-xs transition-all cursor-pointer"
                >
                  View Submission Details
                </button>
              </div>
            ) : (
              /* Initial Unpaid Unlock Card */
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#fff5f6] to-[#faf4ec] border border-[#f8c8ce] text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center mx-auto shadow-sm">
                  <Sparkles className="w-6 h-6 text-[#9a0002]" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold font-display text-[#4a0717]">
                    Unlock {card?.cardType === 'letter' ? 'Heartfelt Letter (₹15 Only)' : '3D Greeting Card (₹10 Only)'}
                  </h4>
                  <p className="text-xs text-[#883144]">
                    {card?.cardType === 'letter'
                      ? 'Unlock secret unboxing link & WhatsApp sharing for your heartfelt letter'
                      : 'Unlock secret 3D interactive unboxing link, WhatsApp sharing & high-res PNG download'}
                  </p>
                </div>

                <div className="flex items-center justify-center space-x-2">
                  <span className="text-xs text-[#883144] font-medium">One-Time Unlock Fee:</span>
                  <span className="text-2xl font-black font-display text-[#9a0002]">₹{price}</span>
                  <span className="text-xs text-[#883144] font-bold">Only</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#e11d48] text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-[#9a0002]/25 transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-pink-200" />
                  <span>Pay ₹{price} via UPI & Unlock ✨</span>
                </button>
              </div>
            )}

            {/* Masked Link Notice (Requirement 7) */}
            <div className="p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] text-[11px] text-[#883144] flex items-start space-x-2">
              <Lock className="w-4 h-4 text-[#9a0002] shrink-0 mt-0.5" />
              <span>
                Shareable unboxing link is withheld until payment verification. Unpaid creations remain watermarked.
              </span>
            </div>

            {/* Save to Collection (Always Free) */}
            <button
              onClick={handleSaveToCollection}
              className="w-full flex items-center justify-center space-x-2 p-2.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] text-[#6e0d25] text-xs font-bold transition-all cursor-pointer"
            >
              <FolderHeart className="w-4 h-4 text-[#9a0002]" />
              <span>{savedSuccess ? 'Card Saved to My Letters!' : 'Save Draft to My Letters (Free)'}</span>
            </button>
          </div>
        ) : (
          /* ================= UNLOCKED APPROVED STATE ================= */
          <>
            {/* Share Link Input Box (Exposed ONLY after payment approval) */}
            <div className="space-y-2.5 mb-6">
              <label className="block text-xs font-bold text-[#4a0717]">
                Secret Interactive Unboxing Link
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={shareableURL}
                  className="flex-1 px-3.5 py-2.5 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl text-xs text-[#4a0717] font-mono select-all focus:outline-none focus:border-[#9a0002]"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-2.5 rounded-xl bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#ffd1d8]" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                </button>
              </div>

              {/* View Count Badge */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#fff0f2] border border-[#f8c8ce] text-xs">
                <span className="flex items-center space-x-1.5 font-bold text-[#9a0002]">
                  <Eye className="w-4 h-4 text-[#9a0002]" />
                  <span>Recipient Views: {viewCount} {viewCount === 1 ? 'view' : 'views'}</span>
                </span>
                <span className="text-[11px] font-semibold text-[#883144]">
                  {viewCount > 0 ? 'Opened by recipient ♥' : 'Not yet opened'}
                </span>
              </div>

              <p className="text-[11px] text-[#883144]">
                Anyone with this link will experience the animated envelope opening, wax seal breaking, sweet music, and your personalized 3D card without watermarks.
              </p>
            </div>

            {/* Action Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {/* WhatsApp Direct Share */}
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center space-x-2 p-3 rounded-xl bg-[#e8f7ee] hover:bg-[#d4f0df] border border-[#a3e3ba] text-[#166534] text-xs font-bold transition-all hover:scale-[1.02] active:scale-98 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#16a34a]" />
                <span>Send via WhatsApp</span>
              </button>

              {/* Download Pristine PNG Image */}
              <button
                onClick={handleDownloadPNG}
                disabled={isDownloading}
                className="flex items-center justify-center space-x-2 p-3 rounded-xl bg-[#faf4ec] hover:bg-[#f5ebe1] border border-[#ebdcd0] text-[#6e0d25] text-xs font-bold transition-all hover:scale-[1.02] active:scale-98 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#9a0002]" />
                <span>{isDownloading ? 'Capturing...' : 'Download Card Image (PNG)'}</span>
              </button>

              {/* Save to Collection */}
              <button
                onClick={handleSaveToCollection}
                className="flex items-center justify-center space-x-2 p-3 rounded-xl bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-[#9a0002] text-xs font-bold transition-all hover:scale-[1.02] active:scale-98 sm:col-span-2 cursor-pointer"
              >
                <FolderHeart className="w-4 h-4 text-[#9a0002]" />
                <span>{savedSuccess ? 'Card Saved to My Letters!' : 'Save to My Letters Collection'}</span>
              </button>
            </div>
          </>
        )}

        {/* Verification Protection Badge */}
        <div className="p-3 bg-[#faf4ec] rounded-xl border border-[#ebdcd0] text-[11px] text-[#883144] flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
          <span>
            Direct Secure UPI Payment to {PAYMENT_CONFIG.upiId}. Protected by manual verification.
          </span>
        </div>
      </div>

      {showPaymentModal && (
        <KhatPaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          itemId={card?.id}
          cardData={card}
          itemType={itemType}
          title={`Unlock ${card?.cardType === 'letter' ? 'Heartfelt Letter' : '3D Greeting Card'}`}
          currentUser={currentUser}
          onSuccess={() => setPaymentStatus(PAYMENT_STATUS.APPROVED)}
        />
      )}
    </div>
  );
};
