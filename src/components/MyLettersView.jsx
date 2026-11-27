import React, { useState, useEffect } from 'react';
import { getLocalCollection, deleteCardFromCollection, getStoredViewCount, fetchServerViewStats } from '../services/shareService';
import { Mail, Trash2, Edit3, Share2, Sparkles, Plus, Clock, Heart, ArrowLeft, Film, Eye } from 'lucide-react';

export const MyLettersView = ({ onLoadCard, onStartNew, onGoBack }) => {
  const [collection, setCollection] = useState(getLocalCollection());
  const [activeFilter, setActiveFilter] = useState('All');
  const [viewStats, setViewStats] = useState(() => {
    const initial = {};
    const items = getLocalCollection();
    items.forEach((item) => {
      initial[item.id] = getStoredViewCount(item.id);
    });
    return initial;
  });

  // Fetch real-time view counts from server for all creator items
  useEffect(() => {
    collection.forEach(async (item) => {
      if (item.id) {
        const stats = await fetchServerViewStats(item.id);
        if (stats && typeof stats.views === 'number') {
          setViewStats((prev) => ({
            ...prev,
            [item.id]: stats.views
          }));
        }
      }
    });
  }, [collection]);

  const handleDelete = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Delete this letter from your collection?')) {
      const updated = deleteCardFromCollection(id);
      setCollection(updated);
    }
  };

  const filters = ['All', 'Animated', 'Cards', 'Letters', 'Drafts'];

  const filteredCollection = collection.filter((item) => {
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Animated') return item.cardType === 'animated' || !!item.scenes;
    if (activeFilter === 'Cards') return item.cardType === 'greeting';
    if (activeFilter === 'Letters') return item.cardType === 'letter';
    if (activeFilter === 'Drafts') return true;
    return true;
  });

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#ebdcd0]">
        <div className="flex items-center space-x-3">
          {onGoBack && (
            <button
              onClick={onGoBack}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] hover:text-[#9a0002] font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0"
              title="Go back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#4a0717]">
              My Letters & Cards
            </h2>
            <p className="text-xs text-[#883144]">
              Your saved creations, sweet memories, and drafts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 max-w-full">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
                activeFilter === f
                  ? 'bg-[#9a0002] text-white shadow-md'
                  : 'bg-[#fffdf9] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#faf4ec]'
              }`}
            >
              {f}
            </button>
          ))}

          <button
            onClick={onStartNew}
            className="flex items-center space-x-1.5 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#6e0d25] text-white text-xs font-bold hover:bg-[#881030] shadow-md transition-all shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Letter</span>
          </button>
        </div>
      </div>

      {/* Collection Grid */}
      {filteredCollection.length === 0 ? (
        <div className="cream-card p-12 text-center max-w-md mx-auto my-12 border-2 border-dashed border-[#f8c8ce]">
          <div className="w-16 h-16 rounded-full bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-[#9a0002]" />
          </div>
          <h3 className="text-xl font-bold font-display text-[#4a0717]">No Letters Found</h3>
          <p className="text-xs text-[#883144] mt-2 mb-6">
            Create your first sweet card or animated storybook letter.
          </p>
          <button
            onClick={onStartNew}
            className="px-6 py-2.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all"
          >
            Create Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCollection.map((item) => {
            const isAnimated = item.cardType === 'animated' || !!item.scenes;
            const viewsCount = item.views ?? viewStats[item.id] ?? 0;
            return (
              <div
                key={item.id}
                onClick={() => onLoadCard(item)}
                className="cream-card p-5 cursor-pointer border border-[#ebdcd0] hover:border-[#9a0002] hover:shadow-xl transition-all group flex flex-col justify-between"
              >
                {/* Card Mini Preview */}
                <div className="h-44 rounded-2xl bg-[#fdf2f4] border border-[#f8c8ce] p-4 flex flex-col justify-between relative overflow-hidden mb-4">
                  <div className="absolute inset-0 bg-gingham-pink opacity-30 pointer-events-none" />
                  <div className="relative z-10 flex justify-between items-center text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fffdf9] font-bold text-[#9a0002] border border-[#f8c8ce]">
                      {isAnimated ? 'Animated Letter' : item.occasion || 'Greeting'}
                    </span>
                    <div className="flex items-center space-x-1.5">
                      {/* Live View Count Badge */}
                      <span
                        className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#fffdf9] border border-[#f8c8ce] text-[10px] font-bold text-[#9a0002] shadow-2xs"
                        title={`${viewsCount} recipient views`}
                      >
                        <Eye className="w-3 h-3 text-[#9a0002]" />
                        <span>{viewsCount} {viewsCount === 1 ? 'view' : 'views'}</span>
                      </span>
                      <span className="p-1 rounded-full bg-white/70">
                        {isAnimated ? <Film className="w-3.5 h-3.5 text-[#9a0002]" /> : <Mail className="w-3.5 h-3.5 text-[#9a0002]" />}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 text-center my-auto px-2">
                    <p className="font-display font-bold text-base text-[#4a0717] line-clamp-1">
                      {item.title || item.coverTitle || 'A Special Letter'}
                    </p>
                    <p className="text-xs text-[#883144] mt-1 font-medium line-clamp-1">
                      {isAnimated && item.envelopeStyle?.openWhenTag
                        ? item.envelopeStyle.openWhenTag
                        : `To: ${item.recipientName || 'Friend'}`}
                    </p>
                    {isAnimated && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-[#9a0002] bg-white/70 px-2 py-0.5 rounded-full border border-[#f8c8ce]">
                        {(item.scenes || []).length} Scenes Timeline
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex justify-between items-center text-[10px] text-[#7e2a3c] border-t border-[#f8c8ce]/60 pt-1.5">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(item.savedAt || Date.now()).toLocaleDateString()}</span>
                    </span>
                    {viewsCount > 0 ? (
                      <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Opened ♥</span>
                      </span>
                    ) : (
                      <span className="font-handwritten text-xs font-bold text-[#9a0002]">
                        {isAnimated ? 'Storybook' : 'Saved'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Toolbar */}
                <div className="flex items-center justify-between pt-2 border-t border-[#ebdcd0]/60">
                  <button
                    onClick={() => onLoadCard(item)}
                    className="flex items-center space-x-1 text-xs font-bold text-[#9a0002] hover:text-[#b30d1a]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isAnimated ? 'Open Timeline Studio' : 'Open in Editor'}</span>
                  </button>

                  <button
                    onClick={(e) => handleDelete(item.id, e)}
                    className="p-1.5 rounded-lg hover:bg-[#fdeaea] text-[#883144] hover:text-[#9a0002] transition-colors cursor-pointer"
                    title="Delete Letter"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
