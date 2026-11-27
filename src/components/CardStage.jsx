import React, { useState } from 'react';
import {
  RefreshCw,
  Sparkles,
  Undo2,
  Redo2,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Layout,
  FileText
} from 'lucide-react';
import { InteractiveCanvas } from './InteractiveCanvas';

export const CardStage = ({
  card,
  activePage = 'front',
  onChangePage,
  onAddPage,
  onDeletePage,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onReorderElement,
  selectedElementId,
  onSelectElement,
  onClearPage,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onTriggerFX,
  cardRef
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const {
    theme = {},
    font = {},
    cardType = 'greeting',
    pages = ['front', 'inside'],
    elements = [],
    activeFX = 'confetti'
  } = card || {};

  const isGreetingCard = (cardType === 'greeting' || (pages.includes('front') && pages.includes('inside'))) && pages.length <= 2;

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-[580px] select-none">
      {/* Top Stage Controls Bar */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-5 bg-[#fffdf9] px-4 py-2.5 rounded-2xl border border-[#ebdcd0] shadow-sm">
        {/* Left: Page Switcher Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {isGreetingCard ? (
            <>
              <button
                onClick={() => onChangePage('front')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activePage === 'front'
                    ? 'bg-[#9a0002] text-white shadow-sm'
                    : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#f5ebe1]'
                }`}
              >
                Front Cover
              </button>

              <button
                onClick={() => onChangePage('inside')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activePage === 'inside'
                    ? 'bg-[#9a0002] text-white shadow-sm'
                    : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#f5ebe1]'
                }`}
              >
                Inside Letter
              </button>
            </>
          ) : (
            <>
              {pages.map((p, idx) => {
                const label = p === 'front' ? 'Cover' : p === 'inside' ? 'Inside' : `Page ${idx + 1}`;
                return (
                  <button
                    key={p}
                    onClick={() => onChangePage(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      activePage === p
                        ? 'bg-[#9a0002] text-white shadow-sm'
                        : 'bg-[#faf4ec] text-[#6e0d25] hover:bg-[#f5ebe1]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

              <button
                onClick={onAddPage}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-[#fdeaea] text-[#9a0002] text-xs font-bold hover:bg-[#fad4dc] transition-all"
                title="Add New Letter Page"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Page</span>
              </button>

              {pages.length > 1 && (
                <button
                  onClick={() => onDeletePage(activePage)}
                  className="p-1.5 rounded-xl bg-[#faf4ec] hover:bg-[#ffe5e5] text-[#883144] hover:text-[#9a0002] transition-all"
                  title="Delete Current Page"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Right: Undo, Redo, Zoom & FX */}
        <div className="flex items-center space-x-2">
          {/* Undo */}
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className={`p-2 rounded-xl border transition-all ${
              canUndo
                ? 'bg-[#faf4ec] hover:bg-[#f5ebe1] border-[#ebdcd0] text-[#6e0d25] cursor-pointer'
                : 'bg-[#faf4ec]/50 border-transparent text-[#6e0d25]/30 cursor-not-allowed'
            }`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          {/* Redo */}
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className={`p-2 rounded-xl border transition-all ${
              canRedo
                ? 'bg-[#faf4ec] hover:bg-[#f5ebe1] border-[#ebdcd0] text-[#6e0d25] cursor-pointer'
                : 'bg-[#faf4ec]/50 border-transparent text-[#6e0d25]/30 cursor-not-allowed'
            }`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#ebdcd0]" />

          {/* Zoom Out */}
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg hover:bg-[#faf4ec] text-[#6e0d25]"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <span className="text-[11px] font-mono text-[#883144] w-9 text-center font-bold">
            {Math.round(zoomLevel * 100)}%
          </span>

          {/* Zoom In */}
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.35, Math.round((z + 0.15) * 100) / 100))}
            className="p-1.5 rounded-lg hover:bg-[#faf4ec] text-[#6e0d25]"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[#ebdcd0]" />

          {/* FX Trigger */}
          <button
            onClick={() => onTriggerFX(activeFX || 'confetti')}
            className="flex items-center space-x-1.5 text-xs text-[#9a0002] hover:text-[#b30d1a] px-3 py-1.5 rounded-full bg-[#fdeaea] border border-[#f8c8ce] transition-all hover:bg-[#fad4dc] active:scale-95 font-bold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Blast FX</span>
          </button>
        </div>
      </div>

      {/* 3D Card Stage Canvas Container */}
      <div className="w-full flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div
          ref={cardRef}
          id="aura-card-element"
          className={`relative transition-transform duration-300 shadow-2xl border-2 border-[#f8c8ce] ${
            card?.templateImage || theme?.templateImage
              ? 'w-[min(340px,calc(100vw-36px))] sm:w-[380px] md:w-[400px] h-[min(480px,calc(100vh-190px))] min-h-[300px] rounded-lg'
              : 'w-full max-w-[380px] sm:max-w-[400px] h-[min(480px,calc(100vh-190px))] min-h-[300px] rounded-xl'
          }`}
          style={{
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'center top',
            boxShadow: '0 25px 60px -15px rgba(110, 13, 37, 0.2), 0 5px 15px rgba(0,0,0,0.05)'
          }}
        >
          <InteractiveCanvas
            pageId={activePage}
            theme={theme}
            font={font}
            templateImage={card?.templateImage || theme?.templateImage || null}
            elements={elements}
            selectedElementId={selectedElementId}
            onSelectElement={onSelectElement}
            onUpdateElement={onUpdateElement}
            onDuplicateElement={onDuplicateElement}
            onDeleteElement={onDeleteElement}
            onReorderElement={onReorderElement}
            isInteractive={true}
            cardType={cardType}
          />
        </div>
      </div>

      {/* Bottom Canvas Hints */}
      <div className="mt-3 flex items-center justify-center space-x-4 text-[11px] text-[#883144] font-medium">
        <span>Click element to select, drag, rotate or resize</span>
        <span>•</span>
        <span>Ctrl+Z: Undo</span>
        <span>•</span>
        <span>Ctrl+D: Duplicate</span>
      </div>
    </div>
  );
};
