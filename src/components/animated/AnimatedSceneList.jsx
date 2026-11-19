import React from 'react';
import { Plus, Trash2, Copy, ArrowUp, ArrowDown, Film, Clock, GripVertical, Sparkles, MapPin, Compass } from 'lucide-react';
import { createDefaultScene } from '../../types/animatedLetter';

export const AnimatedSceneList = ({
  scenes = [],
  activeSceneIndex = 0,
  onSelectScene,
  onAddScene,
  onDuplicateScene,
  onDeleteScene,
  onReorderScene,
  onOpenCustomSceneModal
}) => {
  return (
    <div className="flex flex-col h-full bg-[#fffdf9] rounded-2xl border border-[#ebdcd0] p-3 shadow-sm select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#ebdcd0]">
        <div className="flex items-center space-x-2">
          <Film className="w-4 h-4 text-[#9a0002]" />
          <h3 className="font-display font-bold text-xs text-[#4a0717]">
            Scenes ({scenes.length})
          </h3>
        </div>
        <span className="text-[10px] text-[#883144] font-medium">
          Drag / Reorder
        </span>
      </div>

      {/* Scene List Cards */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {scenes.map((scene, idx) => {
          const isActive = idx === activeSceneIndex;
          const textEl = (scene.elements || []).find((e) => e.type === 'text');
          const stickerEls = (scene.elements || []).filter((e) => e.type === 'sticker');
          const customBg = scene.visual?.customImageUrl;
          const locName = scene.visual?.locationName;

          return (
            <div
              key={scene.id || idx}
              onClick={() => onSelectScene(idx)}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer relative group ${
                isActive
                  ? 'bg-[#fdeaea] border-[#9a0002] shadow-md shadow-[#9a0002]/10 ring-1 ring-[#9a0002]'
                  : 'bg-[#faf4ec] border-[#ebdcd0] hover:border-[#f8c8ce] hover:bg-[#fff9fa]'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center space-x-1.5 flex-1 min-w-0 mr-1">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                      isActive
                        ? 'bg-[#9a0002] text-white'
                        : 'bg-[#ebdcd0] text-[#6e0d25]'
                    }`}
                  >
                    Scene {idx + 1}
                  </span>
                  <span className="text-[11px] font-bold text-[#4a0717] truncate">
                    {locName || scene.title || `Scene ${idx + 1}`}
                  </span>
                </div>

                <div className="flex items-center space-x-1 text-[10px] text-[#883144] shrink-0">
                  <Clock className="w-3 h-3 text-[#9a0002]" />
                  <span>{scene.duration || 4.5}s</span>
                </div>
              </div>

              {/* Scene Snippet Thumbnail Preview */}
              <div
                className="h-14 rounded-lg border border-[#ebdcd0]/70 p-2 flex flex-col justify-between overflow-hidden relative shadow-inner"
                style={{
                  background: customBg ? '#1f0b18' : (scene.background?.gradient || 'linear-gradient(135deg, #fffdf9 0%, #fdeaea 100%)')
                }}
              >
                {/* Custom Background Image if present */}
                {customBg && (
                  <>
                    <img
                      src={customBg}
                      alt="Thumbnail"
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />
                  </>
                )}

                <div className="relative z-1 flex items-center justify-between">
                  <p className={`text-[10px] font-serif line-clamp-1 italic ${customBg ? 'text-white' : 'text-[#4a0717]'}`}>
                    "{textEl?.content || locName || 'Empty scene...'}"
                  </p>
                  {customBg && (
                    <span className="text-[8.5px] bg-[#9a0002]/90 text-white font-bold px-1 py-0.2 rounded shrink-0">
                      AI Art
                    </span>
                  )}
                </div>

                <div className="relative z-1 flex items-center justify-between text-xs">
                  <span className={`text-[10px] font-mono capitalize ${customBg ? 'text-[#fed7aa]' : 'text-[#9a0002]'}`}>
                    {scene.transition || 'fade'}
                  </span>
                  <div className="flex space-x-0.5">
                    {stickerEls.slice(0, 3).map((stk, sIdx) => (
                      <span key={sIdx} className="text-xs">
                        {stk.content}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Actions row on hover / active */}
              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#ebdcd0]/50 text-xs">
                {/* Reorder Buttons */}
                <div className="flex items-center space-x-1">
                  <button
                    disabled={idx === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onReorderScene(idx, idx - 1);
                    }}
                    className="p-1 rounded hover:bg-white text-[#6e0d25] disabled:opacity-30 disabled:hover:bg-transparent"
                    title="Move up"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    disabled={idx === scenes.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onReorderScene(idx, idx + 1);
                    }}
                    className="p-1 rounded hover:bg-white text-[#6e0d25] disabled:opacity-30 disabled:hover:bg-transparent"
                    title="Move down"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                {/* Duplicate & Delete */}
                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateScene(idx);
                    }}
                    className="p-1 rounded hover:bg-white text-[#6e0d25] transition-colors"
                    title="Duplicate scene"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {scenes.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteScene(idx);
                      }}
                      className="p-1 rounded hover:bg-[#ffe5e5] text-[#883144] hover:text-[#9a0002] transition-colors"
                      title="Delete scene"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Buttons: Add Scene & Create Custom Location Scene */}
      <div className="space-y-1.5 mt-2.5 pt-1">
        {onOpenCustomSceneModal && (
          <button
            onClick={onOpenCustomSceneModal}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#9a0002] to-[#b30d1a] hover:from-[#b30d1a] hover:to-[#c81e3b] text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm shadow-[#9a0002]/20 transition-all active:scale-98"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f8c8ce]" />
            <span>+ Custom Location Scene</span>
          </button>
        )}

        <button
          onClick={onAddScene}
          className="w-full py-1.5 px-3 rounded-xl bg-[#fdeaea] hover:bg-[#fad4dc] border border-[#f8c8ce] text-[#9a0002] font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition-all active:scale-98"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Blank Scene</span>
        </button>
      </div>
    </div>
  );
};

