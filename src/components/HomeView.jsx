import React from 'react';
import { ArrowRight } from 'lucide-react';
import { TEMPLATE_CARDS_GALLERY } from '../data/templates';

export const HomeView = ({
  onSelectTab,
  onSelectTemplate,
  onStartCustom,
  onStartCard,
  onStartLetter
}) => {
  const quickActions = [
    {
      id: 'cards',
      emoji: '💌',
      title: 'Greeting Cards',
      desc: 'Interactive 3D Unboxing',
      action: () => {
        if (onStartCard) onStartCard();
        else onSelectTab('templates');
      }
    },
    {
      id: 'letters',
      emoji: '💖',
      title: 'Heartfelt Letters',
      desc: 'Romantic Multi-Page Letter',
      action: () => {
        if (onStartLetter) onStartLetter();
        else onSelectTab('create');
      }
    },
    {
      id: 'animated-letters',
      emoji: '🎬',
      title: 'Animated Letters',
      desc: 'Cinematic Storybook Letter',
      action: () => onSelectTab('animated-letters')
    },
    {
      id: 'suggestions',
      emoji: '💡',
      title: 'AI Suggestions',
      desc: 'Find the perfect words',
      action: () => onSelectTab('create')
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      {/* Hero Banner (Exact match from reference image) */}
      <div className="relative rounded-[2rem] bg-gingham-pink border-2 border-[#f8c8ce] p-5 sm:p-10 md:p-12 overflow-hidden shadow-sm flex flex-col md:flex-row items-center justify-between">
        <div className="relative z-10 max-w-lg space-y-4 text-left">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#fffdf9] border border-[#f8c8ce] text-[#9a0002] text-xs font-bold shadow-xs">
            <span>🍒</span>
            <span>Sweet. Playful. Romantic.</span>
            <span className="text-[10px] text-[#9a0002]/70 ml-0.5">▼</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-display text-[#4a0717] tracking-tight leading-tight">
            Little Cards <br />
            <span className="text-[#9a0002] italic font-serif">Big Feelings</span>
          </h2>

          <p className="text-sm sm:text-base text-[#7e2a3c] font-medium leading-relaxed">
            Create cute, heartfelt cards & letters for every special moment.
          </p>

          <div className="pt-2 flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => onSelectTab('templates')}
              className="flex items-center space-x-2 px-6 py-3 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white font-bold text-sm shadow-md shadow-[#9a0002]/30 transition-all hover:scale-105 active:scale-95"
            >
              <span>Explore Templates</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onStartCustom}
              className="px-5 py-3 rounded-full bg-[#fffdf9] hover:bg-[#f5ebe1] text-[#6e0d25] border border-[#d8b8be] font-bold text-sm shadow-xs transition-all hover:scale-105 active:scale-95"
            >
              Start From Scratch
            </button>
          </div>
        </div>

        {/* Right Hero Artwork Card */}
        <div className="relative z-10 mt-6 md:mt-0 flex items-center justify-center">
          <div className="relative w-full max-w-[280px] sm:max-w-none sm:w-72 h-52 sm:h-56 rounded-2xl bg-[#fffdf9] border border-[#f8c8ce] p-5 shadow-xl flex flex-col justify-between transform rotate-2 hover:rotate-0 transition-transform duration-500">
            <div className="flex justify-between items-start text-lg select-none">
              <span>🍒</span>
              <span>🎀</span>
            </div>
            <div className="text-center my-auto py-2">
              <p className="font-handwritten text-2xl font-bold text-[#9a0002]">
                You're so special to me <span className="text-red-600">❤️</span>
              </p>
              <p className="text-xs text-[#883144] font-medium mt-1">
                A little letter with love
              </p>
            </div>
            <div className="flex justify-between items-center text-xs text-[#7e2a3c] pt-2 border-t border-[#f8c8ce]/40 font-medium select-none">
              <span>Sweet Greetings</span>
              <span className="text-xs">✨ 💖</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Quick Action Cards (Exact match from reference image) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {quickActions.map((action) => (
          <div
            key={action.id}
            onClick={action.action}
            className="bg-[#fffdf9] rounded-2xl p-6 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all border border-[#ebdcd0] hover:border-[#f8c8ce] text-center flex flex-col items-center justify-center group shadow-xs"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#fdeaea] border border-[#f8c8ce]/60 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-xs">
              <span className="text-2xl select-none">{action.emoji}</span>
            </div>
            <h3 className="font-bold text-base text-[#4a0717] group-hover:text-[#9a0002] transition-colors font-display">
              {action.title}
            </h3>
            <p className="text-xs text-[#883144] mt-1 font-medium">
              {action.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Featured Templates Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold font-display text-[#4a0717]">
              Popular Sweet Templates
            </h3>
            <p className="text-xs text-[#883144]">Handcrafted with love, cherries, and bows</p>
          </div>
          <button
            onClick={() => onSelectTab('templates')}
            className="text-xs font-bold text-[#9a0002] hover:text-[#b30d1a] flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TEMPLATE_CARDS_GALLERY.slice(0, 3).map((tpl) => (
            <div
              key={tpl.id}
              onClick={() => onSelectTemplate(tpl)}
              className="cream-card p-5 cursor-pointer border border-[#ebdcd0] hover:border-[#9a0002] hover:shadow-xl transition-all group relative overflow-hidden"
            >
              <div className="h-[320px] aspect-[9/16] rounded-lg bg-[#fdf2f4] border border-[#f8c8ce] relative overflow-hidden mb-3.5 group-hover:scale-[1.02] transition-transform mx-auto">
                {tpl.templateImage ? (
                  <img
                    src={tpl.templateImage}
                    alt={tpl.title}
                    onError={(e) => {
                      const src = e.currentTarget.src;
                      if (src.endsWith('.jpg')) {
                        e.currentTarget.src = src.replace(/\.jpg$/, '.png');
                      } else if (src.endsWith('.png')) {
                        e.currentTarget.src = src.replace(/\.png$/, '.jpg');
                      }
                    }}
                    className="absolute inset-0 w-full h-full object-fill select-none block"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gingham-pink opacity-30 pointer-events-none" />
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-1.5">
                    <h4 className="font-bold text-sm text-[#4a0717]">{tpl.title}</h4>
                    <span className="px-2 py-0.5 rounded-full bg-[#fdeaea] font-bold text-[#9a0002] border border-[#f8c8ce] text-[9.5px]">
                      {tpl.badge || tpl.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#883144] mt-0.5">{tpl.tagline}</p>
                </div>
                <button className="px-3 py-1.5 rounded-full bg-[#9a0002] text-white text-xs font-bold group-hover:bg-[#b30d1a] transition-colors shrink-0">
                  Customize
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
