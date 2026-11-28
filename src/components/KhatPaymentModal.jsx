import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Copy,
  Sparkles,
  ShieldCheck,
  Clock,
  Lock,
  RotateCcw,
  ExternalLink,
  Download,
  MessageCircle,
  RefreshCw
} from 'lucide-react';
import {
  PAYMENT_CONFIG,
  PAYMENT_STATUS,
  buildUpiPaymentUrl,
  getItemPaymentStatus,
  getRecordForItem,
  submitPaymentForVerification,
  cancelOrRetryPendingPayment,
  getPaymentServerConfig,
  verifyRazorpayPayment,
  createPaymentOrder,
  getItemQrCodeUrl
} from '../services/paymentService';
import { createSecureShareLink } from '../services/shareService';
import { getCurrentUser } from '../services/authService';
import { soundEngine } from '../services/audioSynth';
import { triggerFX } from '../services/fxEngine';

// Dynamically load Razorpay standard checkout script if configured
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const KhatPaymentModal = ({
  isOpen = false,
  onClose,
  itemId,
  cardData = null,
  itemType = 'animated', // 'card' (₹10) | 'letter' (₹15) | 'animated' (₹50)
  title = '',
  currentUser = null,
  onSuccess
}) => {
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [payerUpiName, setPayerUpiName] = useState('');
  const [isDownloadingQr, setIsDownloadingQr] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGatewayLoading, setIsGatewayLoading] = useState(false);
  const [gatewayError, setGatewayError] = useState('');
  const [serverConfig, setServerConfig] = useState(null);
  const [showFullQrPreview, setShowFullQrPreview] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(() => getItemPaymentStatus(itemId));
  const [activeRecord, setActiveRecord] = useState(() => getRecordForItem(itemId));
  const [submitError, setSubmitError] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [isGeneratingShareLink, setIsGeneratingShareLink] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [shareLinkError, setShareLinkError] = useState('');

  // Load live server payment configuration
  useEffect(() => {
    getPaymentServerConfig().then(cfg => setServerConfig(cfg));
  }, []);

  useEffect(() => {
    if (isOpen && itemId) {
      const status = getItemPaymentStatus(itemId);
      setCurrentStatus(status);
      setActiveRecord(getRecordForItem(itemId));
      setSubmitError('');
      // Pre-create order on backend
      createPaymentOrder(itemId, itemType, title).catch(() => {});
    }
  }, [isOpen, itemId, itemType, title]);

  useEffect(() => {
    const handleUpdate = () => {
      if (itemId) {
        const nextStatus = getItemPaymentStatus(itemId);
        setCurrentStatus(nextStatus);
        setActiveRecord(getRecordForItem(itemId));
        if (nextStatus === PAYMENT_STATUS.APPROVED && onSuccess) {
          onSuccess();
        }
      }
    };
    window.addEventListener('khat:payment_updated', handleUpdate);
    return () => window.removeEventListener('khat:payment_updated', handleUpdate);
  }, [itemId, onSuccess]);

  // Generate share link immediately when status is APPROVED
  const generateShareLink = async () => {
    if (!itemId) return;
    setIsGeneratingShareLink(true);
    setShareLinkError('');
    try {
      const target = cardData || { id: itemId, cardType: itemType, title: modalTitle };
      const res = await createSecureShareLink(target);
      if (res?.shareUrl) {
        setShareUrl(res.shareUrl);
      }
    } catch (err) {
      console.warn('Modal share link generation error:', err.message);
      setShareLinkError(err.message || 'Could not generate link automatically. Please click retry.');
    } finally {
      setIsGeneratingShareLink(false);
    }
  };

  useEffect(() => {
    if (isOpen && currentStatus === PAYMENT_STATUS.APPROVED && !shareUrl && !isGeneratingShareLink) {
      generateShareLink();
    }
  }, [isOpen, currentStatus, itemId, shareUrl]);

  if (!isOpen) return null;

  const isLetter = itemType === 'letter';
  const isAnimated = itemType === 'animated';
  const amount = isLetter
    ? PAYMENT_CONFIG.pricing.letter // ₹15 only
    : isAnimated
    ? PAYMENT_CONFIG.pricing.animated // ₹50 only
    : PAYMENT_CONFIG.pricing.card; // ₹10 only

  const typeLabel = isLetter
    ? 'Heartfelt Letter'
    : isAnimated
    ? 'Animated Storybook Letter'
    : '3D Greeting Card';

  const modalTitle = title || `Unlock ${typeLabel} (₹${amount} Only)`;
  const upiId = serverConfig?.upiId || PAYMENT_CONFIG.upiId;
  const payeeName = serverConfig?.payeeName || PAYMENT_CONFIG.payeeName;
  const tierQrImage = serverConfig?.qrImages?.[itemType] || getItemQrCodeUrl(itemType);
  const qrImage = tierQrImage || serverConfig?.cleanQrImage || PAYMENT_CONFIG.cleanQrImage;

  const universalUpiUrl = buildUpiPaymentUrl({
    amount,
    upiId,
    note: `Unlock Khat ${isLetter ? 'Letter' : isAnimated ? 'Story' : 'Card'}`
  });

  // Download QR Code directly to gallery / downloads
  const handleDownloadQr = async () => {
    soundEngine.playPop();
    setIsDownloadingQr(true);
    try {
      const response = await fetch(qrImage);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `khat-payment-qr-rs${amount}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000);
      soundEngine.playSuccess();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch {
      // Direct link fallback
      const link = document.createElement('a');
      link.href = qrImage;
      link.download = `khat-payment-qr-rs${amount}.png`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } finally {
      setIsDownloadingQr(false);
    }
  };

  const handleCopyUpiId = () => {
    soundEngine.playPop();
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2200);
  };

  // Submit UPI Account Name to server for verification
  const handleSubmitVerification = async () => {
    const cleanName = payerUpiName.trim();
    if (!cleanName || cleanName.length < 3) {
      setSubmitError('Please enter your full UPI account name (at least 3 characters)');
      return;
    }
    soundEngine.playPop();
    setIsSubmitting(true);
    setSubmitError('');

    try {
      const record = await submitPaymentForVerification(itemId, {
        amount,
        type: itemType,
        title: modalTitle,
        utr: cleanName,
        payerName: cleanName
      });

      setIsSubmitting(false);
      setCurrentStatus(record ? record.status : PAYMENT_STATUS.PENDING);
      setActiveRecord(record);
      soundEngine.playPop();
    } catch (err) {
      setIsSubmitting(false);
      setSubmitError(err.message || 'Failed to submit UPI name for verification');
    }
  };

  // Allow user to cancel or retry pending submission
  const handleRetryPending = () => {
    soundEngine.playPop();
    cancelOrRetryPendingPayment(itemId);
    setPayerUpiName('');
    setCurrentStatus(PAYMENT_STATUS.UNPAID);
    setActiveRecord(null);
  };

  // Razorpay Standard Checkout (Automated Payment Gateway Integration)
  const handlePayViaGateway = async () => {
    setGatewayError('');
    setIsGatewayLoading(true);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded || !window.Razorpay) {
        throw new Error('Razorpay SDK could not be loaded. Please check internet connection.');
      }

      const activeUser = currentUser || getCurrentUser();

      // Create order on server
      const orderRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId,
          itemType,
          title: modalTitle,
          amount: amount * 100, // paise
          currency: 'INR',
          userId: activeUser?.id,
          userEmail: activeUser?.email
        })
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok || !orderData.success) {
        const detail = orderData.diagnostics?.missingVariables
          ? `${orderData.error}: Missing ${orderData.diagnostics.missingVariables.join(', ')} in Vercel`
          : (orderData.error || 'Failed to create payment order');
        throw new Error(detail);
      }

      const rzpOrderId = orderData.order_id || orderData.id || orderData.razorpayOrder?.id;
      const rzpKey = serverConfig?.razorpayKeyId || (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RAZORPAY_KEY_ID) || 'rzp_test_U5SrsJoqPmTs0e';

      const options = {
        key: rzpKey,
        amount: amount * 100,
        currency: 'INR',
        name: 'Khat For You (ख़त)',
        description: modalTitle,
        order_id: rzpOrderId,
        prefill: {
          name: activeUser?.name || '',
          email: activeUser?.email || ''
        },
        modal: {
          ondismiss: () => {
            setIsGatewayLoading(false);
          }
        },
        handler: async (response) => {
          try {
            // Verify HMAC signature cryptographically on server
            const verifyData = await verifyRazorpayPayment({
              itemId,
              orderId: orderData.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              userId: activeUser?.id,
              userEmail: activeUser?.email
            });

            if (verifyData.success) {
              soundEngine.playChime();
              triggerFX('hearts');
              setCurrentStatus(PAYMENT_STATUS.APPROVED);
              if (onSuccess) onSuccess();
            }
          } catch (err) {
            setGatewayError(err.message || 'Signature verification failed');
          } finally {
            setIsGatewayLoading(false);
          }
        },
        theme: {
          color: '#9a0002'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setGatewayError(resp.error?.description || 'Payment was cancelled or declined.');
        setIsGatewayLoading(false);
      });
      rzp.open();
    } catch (err) {
      setGatewayError(err.message || 'Payment gateway encountered an error');
      setIsGatewayLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[10050] overflow-y-auto bg-[#2b050e]/80 backdrop-blur-md flex items-center justify-center p-3 select-none animate-fadeIn">
      <div className="w-full max-w-[340px] sm:max-w-[360px] bg-[#fffdf9] rounded-3xl border-2 border-[#f8c8ce] shadow-2xl relative p-3.5 sm:p-4 overflow-hidden animate-scaleUp">
        {/* Top Decorative Border Scallop */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#9a0002] via-[#e11d48] to-[#9a0002]" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] transition-all cursor-pointer"
          title="Close (Esc)"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {currentStatus === PAYMENT_STATUS.APPROVED ? (
          /* ================= 1. APPROVED UNLOCKED STAGE ================= */
          <div className="py-4 text-center space-y-3 animate-scaleUp">
            <div className="w-11 h-11 rounded-full bg-[#f0fdf4] border-2 border-emerald-600 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <Check className="w-5 h-5 stroke-[3]" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-base font-bold font-display text-[#4a0717]">
                Payment Verified! 🎉
              </h3>
              <p className="text-[11px] text-[#883144]">
                Your {typeLabel} is verified and fully unlocked on the server.
              </p>
            </div>

            {/* Live Generated Secret Share Link */}
            {isGeneratingShareLink ? (
              <div className="p-3 bg-[#faf4ec] border border-[#ebdcd0] rounded-xl flex items-center justify-center space-x-2 text-xs text-[#9a0002] font-semibold animate-pulse">
                <Sparkles className="w-4 h-4 animate-spin text-[#9a0002]" />
                <span>Generating your secret shareable link...</span>
              </div>
            ) : shareUrl ? (
              <div className="space-y-2 text-left bg-[#fff8f9] border border-[#f8c8ce] p-2.5 rounded-2xl">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9a0002] flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 text-[#9a0002]" />
                    <span>Secret Unboxing Link</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100 px-1.5 py-0.5 rounded-full">
                    Active
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 px-2.5 py-1.5 bg-white border border-[#ebdcd0] rounded-lg text-[11px] text-[#4a0717] font-mono select-all focus:outline-none focus:border-[#9a0002]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPop();
                      navigator.clipboard.writeText(shareUrl);
                      setCopiedShareLink(true);
                      setTimeout(() => setCopiedShareLink(false), 2200);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#9a0002] hover:bg-[#b30d1a] text-white text-[11px] font-bold shrink-0 flex items-center space-x-1 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {copiedShareLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedShareLink ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>

                {/* WhatsApp Share Button */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playPop();
                    const text = encodeURIComponent(`I created a sweet unboxing surprise for you! Open your letter here: ${shareUrl}`);
                    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#e8f7ee] hover:bg-[#d4f0df] border border-[#a3e3ba] text-[#166534] text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer shadow-sm active:scale-98"
                >
                  <MessageCircle className="w-4 h-4 text-[#16a34a]" />
                  <span>Send via WhatsApp</span>
                </button>
              </div>
            ) : shareLinkError ? (
              <div className="p-2.5 bg-[#fdeaea] border border-[#f8c8ce] rounded-xl text-center space-y-1.5">
                <p className="text-[11px] text-[#9a0002] font-medium">{shareLinkError}</p>
                <button
                  type="button"
                  onClick={generateShareLink}
                  className="px-3 py-1 bg-[#9a0002] text-white rounded-lg text-[11px] font-bold inline-flex items-center space-x-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry Generating Link</span>
                </button>
              </div>
            ) : (
              <div className="p-2 bg-[#f0fdf4] border border-emerald-200 rounded-xl text-[11px] text-emerald-800 font-medium">
                Watermarks lifted • Secret share link active
              </div>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
            >
              Continue to Unlocked Creation
            </button>
          </div>
        ) : currentStatus === PAYMENT_STATUS.PENDING ? (
          /* ================= 2. PENDING VERIFICATION STAGE ================= */
          <div className="py-3 text-center space-y-2.5 animate-scaleUp">
            <div className="w-12 h-12 rounded-full bg-[#fffbeb] border-2 border-amber-500 text-amber-600 flex items-center justify-center mx-auto shadow-md animate-pulse">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                <span>Under Verification</span>
              </div>
              <h3 className="text-base font-bold font-display text-[#4a0717]">
                Payment Reference Submitted
              </h3>
              <p className="text-[11px] text-[#883144]">
                Awaiting confirmation against bank settlement
              </p>
            </div>

            {/* Receipt Summary Card */}
            <div className="p-2.5 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] text-left text-xs space-y-1.5">
              <div className="flex justify-between items-center border-b border-[#ebdcd0] pb-1">
                <span className="text-[#883144] text-[11px]">Your UPI Name:</span>
                <span className="font-bold text-[#4a0717] text-[11px]">
                  {activeRecord?.payerName || activeRecord?.utr || payerUpiName || 'Under Review'}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-[#ebdcd0] pb-1">
                <span className="text-[#883144] text-[11px]">Amount:</span>
                <span className="font-bold text-[#9a0002] text-[11px]">₹{amount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#883144] text-[11px]">Recipient:</span>
                <span className="font-bold text-[#4a0717] text-[11px]">{payeeName}</span>
              </div>
            </div>

            <div className="p-2 bg-[#fff5f6] border border-[#f8c8ce] rounded-xl text-[10px] text-[#7e2a3c] font-medium leading-relaxed text-left flex items-start space-x-1.5">
              <Lock className="w-3.5 h-3.5 text-[#9a0002] shrink-0 mt-0.5" />
              <span>Creation remains watermarked and share links stay locked until verified.</span>
            </div>

            {/* Action Buttons: Close & Wait vs Retry/Cancel */}
            <div className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-xl bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-xs cursor-pointer shadow-md transition-all active:scale-95"
              >
                Close & Wait for Verification
              </button>

              <button
                type="button"
                onClick={handleRetryPending}
                className="w-full py-1.5 rounded-xl bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] text-[#6e0d25] font-bold text-[11px] cursor-pointer transition-all flex items-center justify-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Change Reference / Re-enter UTR</span>
              </button>
            </div>
          </div>
        ) : (
          /* ================= 3. CLEAN DIRECT UPI & GATEWAY PAYMENT FLOW ================= */
          <div className="space-y-3 pt-0.5">
            {/* Header Badge & Title */}
            <div className="text-center space-y-0.5">
              <div className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] text-[10.5px] font-bold shadow-2xs">
                <Sparkles className="w-3 h-3" />
                <span>₹{amount} Only • Instant Unlock</span>
              </div>
              <h3 className="text-base font-bold font-display text-[#4a0717] line-clamp-1">
                {modalTitle}
              </h3>
            </div>

            {/* Main Action: ⚡ Pay via UPI Gateway (Connected to Razorpay) */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={handlePayViaGateway}
                disabled={isGatewayLoading}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-700/25 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isGatewayLoading ? (
                  <>
                    <span className="animate-spin text-sm">⏳</span>
                    <span>Opening UPI Gateway...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-emerald-200" />
                    <span>⚡ Pay via UPI Gateway (Instant Unlock)</span>
                  </>
                )}
              </button>
              {gatewayError && (
                <p className="text-[10.5px] text-red-600 font-bold text-center mt-1">{gatewayError}</p>
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center justify-center space-x-2 my-1 text-[10px] font-bold text-[#883144]">
              <span className="h-[1px] bg-[#ebdcd0] flex-1" />
              <span>OR SCAN QR TO PAY</span>
              <span className="h-[1px] bg-[#ebdcd0] flex-1" />
            </div>

            {/* Direct Google Pay QR Code Display (Clean 1:1 Aspect Ratio) */}
            <div className="bg-[#fffdf9] p-3 rounded-2xl border border-[#f8c8ce] flex flex-col items-center justify-center space-y-2 shadow-2xs">
              <div
                onClick={() => setShowFullQrPreview(true)}
                className="w-[185px] h-[185px] sm:w-[195px] sm:h-[195px] bg-white rounded-2xl border-2 border-[#f8c8ce] p-1.5 flex items-center justify-center relative cursor-pointer group overflow-hidden shadow-sm"
                title="Click to enlarge QR"
              >
                <img
                  src={qrImage}
                  alt={`Google Pay QR ₹${amount} - ${payeeName}`}
                  className="w-full h-full object-contain rounded-xl select-none block transition-transform group-hover:scale-102"
                  style={{ imageRendering: 'auto' }}
                />
                <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-[#2b050e]/90 text-[9.5px] text-[#f8c8ce] font-bold backdrop-blur-xs flex items-center space-x-1 shadow-md opacity-85 group-hover:opacity-100 transition-opacity">
                  <span>🔍 Enlarge</span>
                </div>
              </div>
              <span className="text-[10px] font-bold text-[#6e0d25]">
                Scan with Google Pay, PhonePe, Paytm, BHIM
              </span>

              {/* Download QR Code Button (Direct download to user's gallery / downloads) */}
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={isDownloadingQr}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#e11d48] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                title="Save QR Code to gallery/photos on device"
              >
                <Download className="w-4 h-4 text-pink-200" />
                <span>
                  {isDownloadingQr
                    ? 'Saving to Gallery...'
                    : downloadSuccess
                    ? '✓ QR Saved to Gallery!'
                    : `📥 Download QR Code (₹${amount})`}
                </span>
              </button>
              <p className="text-[9.5px] text-center text-[#883144] leading-tight">
                💡 Download QR ➔ Open any UPI app ➔ <strong>"Scan from Gallery"</strong> ➔ Pay ₹{amount}
              </p>
            </div>

            {/* Safe & Secure Disclaimer */}
            <div className="flex items-center justify-center space-x-1 text-[9.5px] text-[#883144] pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-green-700" />
              <span>100% Safe & Secure UPI Checkout • Instant Unlock</span>
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen QR Inspection Modal (Guarantees zero-loss scanning from any distance) */}
      {showFullQrPreview && (
        <div
          onClick={() => setShowFullQrPreview(false)}
          className="fixed inset-0 z-[10100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fadeIn cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#fffdf9] p-4 rounded-3xl border-2 border-[#f8c8ce] max-w-sm w-full flex flex-col items-center space-y-3 relative shadow-2xl animate-scaleUp"
          >
            <button
              onClick={() => setShowFullQrPreview(false)}
              className="absolute top-3 right-3 p-1 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <span className="text-xs font-bold text-[#4a0717] pt-1">
              Google Pay UPI QR · {payeeName}
            </span>

            <div className="w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] bg-white rounded-2xl border-2 border-[#f8c8ce] p-2 flex items-center justify-center overflow-hidden shadow-sm">
              <img
                src={qrImage}
                alt={`Full Google Pay QR ₹${amount} - ${payeeName}`}
                className="w-full h-full object-contain select-none rounded-xl"
                style={{ imageRendering: 'auto' }}
              />
            </div>

            <div className="text-center space-y-0.5">
              <span className="text-xs font-bold text-[#9a0002] block">
                ₹{amount} Fixed Amount Automatically Set on Scan
              </span>
              <p className="text-[11px] text-[#883144] font-medium text-center">
                Scan with any UPI app (Google Pay, PhonePe, Paytm, BHIM)
              </p>
            </div>

            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={isDownloadingQr}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#e11d48] text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-pink-200" />
              <span>
                {isDownloadingQr
                  ? 'Saving to Gallery...'
                  : downloadSuccess
                  ? '✓ Saved to Gallery!'
                  : `📥 Download QR to Gallery (₹${amount})`}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
