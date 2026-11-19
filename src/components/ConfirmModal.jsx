import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export const ConfirmModal = ({
  isOpen,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Yes, Proceed',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'danger'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#3b0914]/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fadeIn">
      <div className="w-full max-w-sm cream-card p-6 border-2 border-[#f8c8ce] shadow-2xl relative animate-scaleUp text-center space-y-4">
        {/* Close Icon */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-[#faf4ec] text-[#6e0d25] hover:bg-[#f5ebe1] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Warning Icon */}
        <div className="w-12 h-12 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center mx-auto text-2xl shadow-inner">
          <AlertTriangle className="w-6 h-6 text-[#9a0002]" />
        </div>

        <div>
          <h3 className="text-lg font-bold font-display text-[#4a0717]">
            {title}
          </h3>
          <p className="text-xs text-[#883144] mt-1.5 leading-relaxed">
            {message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 pt-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-full bg-[#faf4ec] hover:bg-[#f5ebe1] border border-[#ebdcd0] text-[#6e0d25] text-xs font-bold transition-all"
          >
            {cancelText}
          </button>

          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
