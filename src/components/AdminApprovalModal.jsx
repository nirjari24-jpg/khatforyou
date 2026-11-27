import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  ShieldCheck,
  Clock,
  Ban,
  CheckCircle2,
  Copy,
  Lock,
  RefreshCw,
  AlertCircle,
  KeyRound,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  adminFetchPendingOrders,
  adminVerifyPaymentOnServer,
  PAYMENT_CONFIG,
  PAYMENT_STATUS
} from '../services/paymentService';
import { soundEngine } from '../services/audioSynth';
import { triggerFX } from '../services/fxEngine';

export const AdminApprovalModal = ({ isOpen = false, onClose }) => {
  const [adminKey, setAdminKey] = useState(() => {
    return sessionStorage.getItem('khat_admin_auth_key') || '';
  });
  const [tempKeyInput, setTempKeyInput] = useState('');
  const [showKeyPassword, setShowKeyPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const fetchOrders = async (keyToUse = adminKey) => {
    if (!keyToUse) return;
    setIsLoading(true);
    setActionError('');
    try {
      const pendingList = await adminFetchPendingOrders(keyToUse);
      setOrders(pendingList);
      setIsAuthenticated(true);
      setAuthError('');
      sessionStorage.setItem('khat_admin_auth_key', keyToUse);
    } catch (err) {
      setIsAuthenticated(false);
      setAuthError(err.message || 'Invalid administrator key');
      sessionStorage.removeItem('khat_admin_auth_key');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (adminKey) {
        fetchOrders(adminKey);
      } else {
        setIsAuthenticated(false);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleLogin = (e) => {
    e.preventDefault();
    if (!tempKeyInput.trim()) return;
    soundEngine.playPop();
    setAdminKey(tempKeyInput.trim());
    fetchOrders(tempKeyInput.trim());
  };

  const handleLogout = () => {
    soundEngine.playPop();
    setAdminKey('');
    setTempKeyInput('');
    setIsAuthenticated(false);
    sessionStorage.removeItem('khat_admin_auth_key');
    setOrders([]);
  };

  const handleApprove = async (order) => {
    soundEngine.playPop();
    setActionError('');
    try {
      await adminVerifyPaymentOnServer(
        order.itemId,
        'approve',
        adminKey,
        `Approved by owner Nirjari Purohit for UTR ${order.utr || 'VERIFIED'}`
      );
      soundEngine.playChime();
      triggerFX('hearts');
      fetchOrders(adminKey);
    } catch (err) {
      setActionError(err.message || 'Failed to approve payment');
    }
  };

  const handleReject = async (order) => {
    soundEngine.playPop();
    setActionError('');
    try {
      await adminVerifyPaymentOnServer(
        order.itemId,
        'reject',
        adminKey,
        'UTR reference not found in bank statement'
      );
      fetchOrders(adminKey);
    } catch (err) {
      setActionError(err.message || 'Failed to reject payment');
    }
  };

  const handleCopyUtr = (utr, id) => {
    navigator.clipboard.writeText(utr);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const totalPendingAmount = orders.reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  return (
    <div className="fixed inset-0 z-[10060] overflow-y-auto bg-[#2b050e]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 select-none animate-fadeIn">
      <div className="w-full max-w-2xl bg-[#fffdf9] rounded-3xl border-2 border-[#f8c8ce] shadow-2xl relative p-5 sm:p-6 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#ebdcd0]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center shadow-xs">
              <ShieldCheck className="w-5 h-5 text-[#9a0002]" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-display text-[#4a0717]">
                Owner Payment Approvals
              </h3>
              <p className="text-xs text-[#883144]">
                Khat For You • Official UPI Verification ({PAYMENT_CONFIG.upiId})
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isAuthenticated && (
              <button
                onClick={() => fetchOrders(adminKey)}
                disabled={isLoading}
                className="p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] transition-all cursor-pointer"
                title="Refresh pending orders"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] text-[#6e0d25] transition-all cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* State 1: Password / Key Authentication Gate */}
        {!isAuthenticated ? (
          <form onSubmit={handleLogin} className="py-8 px-4 max-w-md mx-auto w-full text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold font-display text-[#4a0717]">
                Administrator Authentication Required
              </h4>
              <p className="text-xs text-[#883144]">
                Enter your secret owner key from the server environment to verify bank settlements.
              </p>
            </div>

            <div className="relative text-left">
              <input
                type={showKeyPassword ? 'text' : 'password'}
                value={tempKeyInput}
                onChange={(e) => setTempKeyInput(e.target.value)}
                placeholder="Enter ADMIN_SECRET_KEY..."
                className="w-full text-xs font-mono px-3.5 py-2.5 rounded-xl bg-[#faf4ec] border border-[#ebdcd0] focus:border-[#9a0002] focus:bg-white focus:outline-none text-[#4a0717] pr-10"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowKeyPassword(!showKeyPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#883144] hover:text-[#4a0717]"
              >
                {showKeyPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {authError && (
              <div className="p-2 rounded-xl bg-red-50 border border-red-200 text-[11px] font-bold text-red-700 flex items-center justify-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !tempKeyInput.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#c81e3b] hover:from-[#b30d1a] hover:to-[#e11d48] text-white text-xs font-bold shadow-md shadow-[#9a0002]/25 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Verifying...' : 'Unlock Approval Portal'}
            </button>
          </form>
        ) : (
          /* State 2: Authenticated Pending Orders Management */
          <>
            {/* Stats Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-3">
              <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] text-center">
                <span className="text-[10px] text-[#883144] font-medium block">Orders Pending Review</span>
                <span className="text-xl font-bold font-display text-[#b45309]">
                  {orders.length}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] text-center">
                <span className="text-[10px] text-[#883144] font-medium block">Total Pending Revenue</span>
                <span className="text-xl font-black font-display text-[#9a0002]">
                  ₹{totalPendingAmount}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#faf4ec] border border-[#ebdcd0] text-center col-span-2 sm:col-span-1 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-xl bg-[#fffdf9] hover:bg-[#fdeaea] border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] transition-all cursor-pointer"
                >
                  Lock Session
                </button>
              </div>
            </div>

            {actionError && (
              <div className="p-2 mb-2 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Instruction Notice */}
            <div className="p-2.5 rounded-xl bg-[#fff5f6] border border-[#f8c8ce] text-[11px] text-[#7e2a3c] mb-3 flex items-start space-x-2">
              <Lock className="w-4 h-4 text-[#9a0002] shrink-0 mt-0.5" />
              <span>
                <strong>Owner Verification:</strong> Check Google Pay or SBI bank app to match each UTR and amount (₹10/₹15/₹50) before clicking Approve. Only approved orders can generate share links.
              </span>
            </div>

            {/* Orders List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[220px]">
              {orders.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-[#883144] space-y-2 border-2 border-dashed border-[#ebdcd0] rounded-2xl">
                  <Clock className="w-8 h-8 text-[#883144]/40" />
                  <p className="text-xs font-bold text-[#4a0717]">No pending payments awaiting review</p>
                  <p className="text-[11px] text-[#883144]">
                    When users scan your QR code and submit their 12-digit UTR, their orders will appear here for verification.
                  </p>
                </div>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.orderId || o.itemId}
                    className="p-3.5 rounded-2xl border bg-[#fffaf0] border-[#fde047] transition-all space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-[#4a0717]">
                            {o.title || `Creation ${o.itemId?.slice(0, 10)}...`}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/80 border border-neutral-300">
                            {o.itemType === 'animated' ? 'Story (₹50)' : o.itemType === 'letter' ? 'Letter (₹15)' : 'Card (₹10)'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                            Pending
                          </span>
                        </div>

                        {/* UPI Name / Reference */}
                        <div className="flex items-center space-x-2 text-xs font-mono text-[#4a0717]">
                          <span className="text-[10.5px] font-sans text-[#883144]">UPI Name / Ref:</span>
                          <span className="font-bold bg-white px-2 py-0.5 rounded border border-[#ebdcd0] select-all">
                            {o.payerName || o.utr || 'NO_REF'}
                          </span>
                          <button
                            onClick={() => handleCopyUtr(o.payerName || o.utr, o.orderId)}
                            className="p-1 hover:bg-neutral-200/60 rounded text-[#883144] cursor-pointer"
                            title="Copy UPI name/reference to check bank statement"
                          >
                            {copiedId === o.orderId ? (
                              <Check className="w-3.5 h-3.5 text-green-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="text-[10px] text-[#883144]">
                          Amount: <strong className="text-[#9a0002]">₹{o.amount}</strong> • Submitted:{' '}
                          {o.createdAt ? new Date(o.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Recently'}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center space-x-2 shrink-0">
                        <button
                          onClick={() => handleApprove(o)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1 shadow-sm transition-all active:scale-95 cursor-pointer"
                          title="Confirm amount received in bank statement"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve & Unlock</span>
                        </button>
                        <button
                          onClick={() => handleReject(o)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold transition-all active:scale-95 cursor-pointer"
                          title="Reject order (e.g. UTR not found)"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 mt-3 border-t border-[#ebdcd0] text-[10px] text-[#883144] flex items-center justify-between">
              <span>Direct Bank Statement Verification • Zero Auto-Approval</span>
              <span className="font-mono">Khat For You Security Shield</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
