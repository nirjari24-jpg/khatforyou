import React from 'react';
import { Bookmark, Save, ArrowLeft, X, Sparkles } from 'lucide-react';

export const DraftLeaveModal = ({
  isOpen,
  title = 'Save your draft before leaving?',
  message = 'You have edits in progress. Would you like to save this as a draft so you can continue later?',
  onSaveAndLeave,
  onDiscardAndLeave,
  onStay
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fadeIn">
      <div className="w-full max-w-md cream-card p-6 sm:p-7 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp text-center space-y-4">
        {/* Close Button */}
        <button
          onClick={onStay}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] text-[#6e0d25] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Sweet Icon */}
        <div className="w-14 h-14 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center mx-auto shadow-inner text-[#9a0002]">
          <Bookmark className="w-6 h-6" />
        </div>

        <div>
          <h3 className="text-lg sm:text-xl font-bold font-display text-[#4a0717]">
            {title}
          </h3>
          <p className="text-xs text-[#883144] mt-1.5 leading-relaxed">
            {message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col space-y-2 pt-2">
          {/* Save Draft & Leave (Primary) */}
          <button
            onClick={onSaveAndLeave}
            className="w-full py-2.5 px-4 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all flex items-center justify-center space-x-2 active:scale-98"
          >
            <Save className="w-4 h-4" />
            <span>Save Draft & Leave</span>
          </button>

          {/* Discard & Leave */}
          <button
            onClick={onDiscardAndLeave}
            className="w-full py-2 px-4 rounded-full bg-[#faf4ec] hover:bg-[#ffe5e5] border border-[#ebdcd0] text-[#883144] hover:text-[#9a0002] text-xs font-bold transition-all flex items-center justify-center space-x-1.5"
          >
            <span>Don’t Save & Leave</span>
          </button>

          {/* Keep Editing (Cancel) */}
          <button
            onClick={onStay}
            className="w-full py-1.5 text-xs text-[#6e0d25] hover:underline font-semibold"
          >
            Keep Editing
          </button>
        </div>
      </div>
    </div>
  );
};
