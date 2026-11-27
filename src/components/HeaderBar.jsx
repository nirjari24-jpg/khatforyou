import React, { useState } from 'react';
import { Search, Bell, Volume2, VolumeX, Eye, Share2, ArrowLeft, User, Copy, Check } from 'lucide-react';
import { getOrGenerateUserId } from '../services/shareService';

export const HeaderBar = ({
  searchQuery,
  onSearchChange,
  isPlayingMusic,
  onToggleMusic,
  onOpenReceiverMode,
  onOpenExport,
  canGoBack = false,
  onGoBack,
  activeTab = 'home'
}) => {
  const isHomePage = activeTab === 'home';
  const [userId] = useState(() => getOrGenerateUserId());
  const [copied, setCopied] = useState(false);

  const handleCopyUserId = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(userId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <header className="w-full bg-[#fffdf9]/90 backdrop-blur-md border-b border-[#ebdcd0] px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-20 shadow-xs select-none">
      {/* Left: Back Button & Search Input */}
      <div className="flex items-center space-x-2.5">
        {canGoBack && (
          <button
            onClick={onGoBack}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-[#9a0002] font-bold text-xs shadow-xs transition-all active:scale-95 group shrink-0 cursor-pointer"
            title="Go back to previous page"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform text-[#9a0002]" />
            <span className="font-display font-bold tracking-wide">Back</span>
          </button>
        )}

        {/* Search Input (Hidden on Home page) */}
        {!isHomePage && (
          <div className="relative w-52 sm:w-72 md:w-80">
            <Search className="w-3.5 h-3.5 text-[#883144] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search templates & letters..."
              className="w-full pl-9 pr-4 py-1.5 rounded-full text-xs font-medium bg-[#faf4ec] border border-[#ebdcd0] text-[#3b0914] placeholder-[#a65d6e] focus:outline-none focus:ring-2 focus:ring-[#9a0002]/30 focus:border-[#9a0002] transition-all"
            />
          </div>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Music Player (Hidden on Home page) */}
        {!isHomePage && (
          <button
            onClick={onToggleMusic}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isPlayingMusic
                ? 'bg-[#9a0002] text-white border-[#9a0002] shadow-sm'
                : 'bg-[#faf4ec] text-[#6e0d25] border-[#ebdcd0] hover:bg-[#f5ebe1]'
            }`}
            title={isPlayingMusic ? 'Pause Sweet Tune' : 'Play Background Music'}
          >
            {isPlayingMusic ? <Volume2 className="w-3.5 h-3.5 animate-bounce" /> : <VolumeX className="w-3.5 h-3.5 text-[#883144]" />}
            <span className="hidden md:inline">{isPlayingMusic ? 'Sweet Music On' : 'Music Off'}</span>
          </button>
        )}

        {/* Live Preview Button (Displayed on Home & all views) */}
        <button
          onClick={onOpenReceiverMode}
          className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#fdeaea] text-[#6e0d25] border border-[#f8c8ce] hover:bg-[#fad4dc] transition-all shadow-2xs active:scale-95 cursor-pointer"
          title="Interactive Preview"
        >
          <Eye className="w-3.5 h-3.5 text-[#9a0002]" />
          <span className="hidden sm:inline">Interactive Preview</span>
          <span className="sm:hidden">Preview</span>
        </button>

        {/* Share & Send (Hidden on Home page) */}
        {!isHomePage && (
          <button
            onClick={onOpenExport}
            className="flex items-center space-x-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold bg-[#9a0002] text-white hover:bg-[#b30d1a] shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share & Send</span>
            <span className="sm:hidden">Share</span>
          </button>
        )}

        {!isHomePage && (
          <div className="h-5 w-px bg-[#ebdcd0] hidden sm:block" />
        )}

        {/* Notification Bell (Hidden on Home page) */}
        {!isHomePage && (
          <button className="relative p-2 rounded-full hover:bg-[#faf4ec] text-[#6e0d25] transition-colors hidden sm:block cursor-pointer">
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-[#9a0002] absolute top-1.5 right-1.5" />
          </button>
        )}

        {/* User ID Pill Badge & Profile Avatar */}
        <div className="flex items-center space-x-2 pl-1">
          <button
            type="button"
            onClick={handleCopyUserId}
            className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] border border-[#ebdcd0] text-[#6e0d25] transition-all shadow-2xs group cursor-pointer"
            title="Click to copy User ID"
          >
            <span className="text-[10px] font-bold text-[#883144] uppercase tracking-wider">User ID:</span>
            <span className="font-mono text-xs font-bold text-[#3b0914] tracking-wide select-all">
              {userId}
            </span>
            {copied ? (
              <span className="text-[10px] text-emerald-700 font-bold flex items-center space-x-0.5 ml-0.5">
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="hidden xs:inline">Copied</span>
              </span>
            ) : (
              <Copy className="w-3 h-3 text-[#a65d6e] group-hover:text-[#6e0d25] transition-colors ml-0.5" />
            )}
          </button>

          <div
            className="w-8 h-8 rounded-full bg-[#6e0d25] text-[#fff0f2] flex items-center justify-center font-bold text-xs border-2 border-[#fffdf9] shadow-sm shrink-0"
            title={`Logged in as ${userId}`}
          >
            <User className="w-4 h-4 text-[#fff0f2]" />
          </div>
        </div>
      </div>
    </header>
  );
};

