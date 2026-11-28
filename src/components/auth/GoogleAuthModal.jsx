import React, { useState } from 'react';
import { X, Sparkles, AlertCircle, Check } from 'lucide-react';
import { handleGoogleAuth, EMAIL_REGEX } from '../../services/authService';
import { soundEngine } from '../../services/audioSynth';
import { triggerFX } from '../../services/fxEngine';

export const GoogleAuthModal = ({
  isOpen = false,
  onClose,
  mode = 'login', // 'login' | 'register'
  onSuccess,
  onSwitchMode
}) => {
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');

    const clean = googleEmail.trim().toLowerCase();
    if (!clean || !EMAIL_REGEX.test(clean)) {
      setError('Please enter a valid Google email address (e.g. name@gmail.com)');
      soundEngine.playPop();
      return;
    }

    try {
      setIsLoading(true);
      const user = await handleGoogleAuth({
        email: clean,
        name: googleName || clean.split('@')[0],
        mode
      });

      soundEngine.playSuccess();
      triggerFX('hearts');
      if (onSuccess) onSuccess(user);
    } catch (err) {
      soundEngine.playPop();
      setError(err.message || 'Google authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="fixed inset-0 z-[10060] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 animate-fadeIn select-none font-body">
      <div className="w-full max-w-sm bg-white rounded-3xl border border-gray-200 shadow-2xl p-6 relative overflow-hidden animate-scaleUp">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Google Branding Header */}
        <div className="text-center space-y-2 mb-5">
          <div className="w-12 h-12 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" />
              <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.8 0 12s.7 3.3 1.9 5.7l3.7-2.9z" />
              <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.4C3.7 20.1 7.5 23 12 23z" />
            </svg>
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {isLogin ? 'Sign in with Google' : 'Register with Google'}
            </h3>
            <p className="text-xs text-gray-500">
              to continue to <span className="font-semibold text-[#9a0002]">Khat For You ♥</span>
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium space-y-1.5 animate-shake">
            <div className="flex items-start space-x-1.5">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {onSwitchMode && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  onSwitchMode(isLogin ? 'register' : 'login');
                }}
                className="text-xs font-bold underline text-[#9a0002] block mt-1 hover:text-[#b30d1a] cursor-pointer"
              >
                {isLogin ? 'Switch to Register with Google →' : 'Switch to Login with Google →'}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700 block">Your Name</label>
              <input
                type="text"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Google Profile Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002]"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-700 block">Google Email</label>
            <input
              type="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#3367D6] text-white text-xs font-bold shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-70 active:scale-98"
          >
            {isLoading ? (
              <Sparkles className="w-4 h-4 animate-spin text-white" />
            ) : (
              <span>{isLogin ? 'Sign In to Account' : 'Complete Google Registration'}</span>
            )}
          </button>
        </form>

        <p className="text-[11px] text-gray-400 text-center mt-4">
          Strictly protected by Khat For You security. Your data stays safe and linked to this email.
        </p>
      </div>
    </div>
  );
};
