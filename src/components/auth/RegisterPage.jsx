import React, { useState } from 'react';
import { User, Mail, Lock, Eye, EyeOff, ArrowLeft, Heart, Sparkles } from 'lucide-react';
import { registerUser } from '../../services/authService';
import { GoogleAuthModal } from './GoogleAuthModal';
import { triggerFX } from '../../services/fxEngine';
import { soundEngine } from '../../services/audioSynth';

export const RegisterPage = ({
  onNavigateHome,
  onSwitchToLogin,
  onSuccess
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      soundEngine.playPop();
      return;
    }

    try {
      setIsLoading(true);
      const user = registerUser({ fullName, email, password });
      soundEngine.playSuccess();
      triggerFX('hearts');
      setRegisterSuccess(true);

      setTimeout(() => {
        if (onSuccess) onSuccess(user);
        else if (onNavigateHome) onNavigateHome();
      }, 1000);
    } catch (err) {
      soundEngine.playPop();
      setError(err.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = (user) => {
    setShowGoogleModal(false);
    setRegisterSuccess(true);
    setTimeout(() => {
      if (onSuccess) onSuccess(user);
      else if (onNavigateHome) onNavigateHome();
    }, 900);
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between overflow-x-hidden bg-[#faf2e6] select-none font-body">
      {/* Red Gingham Scalloped Top Accent */}
      <div
        className="w-full h-8 sm:h-10 bg-repeat-x bg-contain relative z-10"
        style={{
          backgroundImage: "radial-gradient(circle at 10px 0, transparent 8px, #b32638 9px), linear-gradient(#b32638, #b32638)",
          backgroundSize: "20px 20px"
        }}
      />

      {/* Top Floating Nav */}
      <div className="w-full max-w-5xl mx-auto px-4 pt-3 flex items-center justify-between relative z-20">
        <button
          onClick={onNavigateHome}
          className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#fffdf9]/90 hover:bg-[#fffdf9] border border-[#f8c8ce] text-[#9a0002] font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Khat For You</span>
        </button>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-[#883144] hidden sm:inline">Already registered?</span>
          <button
            onClick={onSwitchToLogin}
            className="px-3.5 py-1.5 rounded-full bg-[#fffdf9] hover:bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] font-bold text-xs transition-all shadow-xs cursor-pointer"
          >
            Login Here ♥
          </button>
        </div>
      </div>

      {/* Main Content Arena */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 relative z-10">
        {/* Khat For You Brand Header */}
        <div className="text-center space-y-1 mb-5">
          <div className="inline-flex items-center space-x-1.5 justify-center">
            <h1 className="font-display font-black text-3xl sm:text-4xl text-[#580d1e] tracking-tight leading-none drop-shadow-xs">
              Khat For You
            </h1>
            <span className="text-base text-[#9a0002]">♥</span>
          </div>

          <div className="flex items-center justify-center space-x-1 text-xs text-[#9a0002]">
            <span>🎀</span>
          </div>

          <p className="font-handwritten text-[#88283d] text-base sm:text-lg italic font-semibold tracking-wide">
            Some feelings deserve their own little world. ♥
          </p>
        </div>

        {/* Dedicated Register Card Frame */}
        <div className="w-full max-w-md bg-[#fffaf3] rounded-[2.2rem] border-2 border-[#f2c4cb] p-6 sm:p-8 shadow-xl shadow-[#881030]/10 relative backdrop-blur-xs">
          {/* Card Top Ribbon Bow */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex items-center justify-center">
            <span className="text-2xl drop-shadow-xs">🎀</span>
          </div>

          {/* Mode Tabs: Login | Register (Active) */}
          <div className="flex items-center justify-center mb-5">
            <div className="flex items-center p-1 rounded-full bg-[#fcedee] border border-[#f8c8ce] w-full max-w-xs shadow-inner">
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="flex-1 py-1.5 rounded-full text-[#6e0d25] hover:text-[#9a0002] font-semibold text-xs transition-all flex items-center justify-center cursor-pointer"
              >
                <span>Login</span>
              </button>
              <button
                type="button"
                className="flex-1 py-1.5 rounded-full bg-[#9a0002] text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center space-x-1"
              >
                <span>Register</span>
                <span className="text-[10px]">♥</span>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="p-2.5 rounded-xl bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] text-xs font-semibold text-center animate-shake">
                {error}
              </div>
            )}

            {registerSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center flex items-center justify-center space-x-1.5 animate-fadeIn">
                <Sparkles className="w-4 h-4 text-emerald-600 animate-spin" />
                <span>Account created with love! Welcome to Khat For You ♥</span>
              </div>
            )}

            {/* Full Name */}
            <div className="space-y-1">
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#fae8eb] flex items-center justify-center text-[#9a0002]">
                  <User className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full pl-12 pr-4 py-2.5 rounded-full bg-[#fffdf9] border border-[#e8c0c8] text-xs font-semibold text-[#3b0914] placeholder-[#b86d7e] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] transition-all"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1">
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#fae8eb] flex items-center justify-center text-[#9a0002]">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address (e.g. name@example.com)"
                  className="w-full pl-12 pr-4 py-2.5 rounded-full bg-[#fffdf9] border border-[#e8c0c8] text-xs font-semibold text-[#3b0914] placeholder-[#b86d7e] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#fae8eb] flex items-center justify-center text-[#9a0002]">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (minimum 4 characters)"
                  className="w-full pl-12 pr-10 py-2.5 rounded-full bg-[#fffdf9] border border-[#e8c0c8] text-xs font-semibold text-[#3b0914] placeholder-[#b86d7e] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#b86d7e] hover:text-[#9a0002] transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#fae8eb] flex items-center justify-center text-[#9a0002]">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="w-full pl-12 pr-10 py-2.5 rounded-full bg-[#fffdf9] border border-[#e8c0c8] text-xs font-semibold text-[#3b0914] placeholder-[#b86d7e] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#b86d7e] hover:text-[#9a0002] transition-colors p-1"
                >
                  {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Register Submit Button */}
            <button
              type="submit"
              disabled={isLoading || registerSuccess}
              className="w-full py-3 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/25 transition-all hover:scale-[1.01] active:scale-98 flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-70 mt-2"
            >
              <span>Create Account</span>
              <Heart className="w-3.5 h-3.5 fill-current" />
            </button>
          </form>

          {/* Social Divider */}
          <div className="relative my-4 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#ebd0d5]" />
            </div>
            <span className="relative px-3 bg-[#fffaf3] text-[11px] font-semibold text-[#9c4c5e]">
              or register with Google
            </span>
          </div>

          {/* Google Only Register Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setShowGoogleModal(true);
              }}
              className="w-full py-2.5 px-4 rounded-full bg-white hover:bg-[#fff5f6] border border-[#ebd0d5] hover:border-[#f8c8ce] flex items-center justify-center space-x-2.5 shadow-xs hover:shadow-sm active:scale-98 transition-all cursor-pointer text-xs font-bold text-gray-700"
              title="Sign up with Google"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" />
                <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.8 0 12s.7 3.3 1.9 5.7l3.7-2.9z" />
                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.4C3.7 20.1 7.5 23 12 23z" />
              </svg>
              <span>Sign up with Google</span>
            </button>
          </div>

          {/* Switch to Login link */}
          <div className="text-center mt-5 pt-2 border-t border-[#f5d9de]">
            <p className="text-xs text-[#88283d] font-semibold">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-[#9a0002] font-bold underline hover:text-[#b30d1a] cursor-pointer"
              >
                Login ♥
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Google Authentication Modal */}
      <GoogleAuthModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        mode="register"
        onSuccess={handleGoogleSuccess}
        onSwitchMode={onSwitchToLogin}
      />

      {/* Bottom Aesthetic Puppies & Gingham Tablecloth Footer */}
      <div className="w-full relative z-10 select-none pointer-events-none mt-2">
        {/* Left Puppies */}
        <div className="absolute left-2 sm:left-6 md:left-12 bottom-6 sm:bottom-8 w-28 sm:w-36 md:w-44 z-20">
          <img
            src="/auth/puppies_left.png"
            alt="Cute puppies with gingham bow"
            className="w-full h-auto drop-shadow-md filter saturate-105"
          />
        </div>

        {/* Right Puppy with Rose */}
        <div className="absolute right-2 sm:right-6 md:right-12 bottom-6 sm:bottom-8 w-28 sm:w-36 md:w-44 z-20">
          <img
            src="/auth/puppy_right.png"
            alt="Puppy with rose and lipstick kisses"
            className="w-full h-auto drop-shadow-md filter saturate-105"
          />
        </div>

        {/* Red Gingham Tablecloth Bottom Border */}
        <div
          className="w-full h-14 sm:h-16 relative"
          style={{
            backgroundImage: "radial-gradient(circle at 12px 100%, transparent 10px, #b32638 11px), linear-gradient(#b32638, #b32638)",
            backgroundSize: "24px 24px"
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center text-[10px] sm:text-xs text-[#ffe2e7] font-serif italic tracking-wider">
            <span>© 2026 Khat For You • Some feelings deserve their own little world ♥</span>
          </div>
        </div>
      </div>
    </div>
  );
};
