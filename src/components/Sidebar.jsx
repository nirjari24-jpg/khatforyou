import React, { useState, useEffect } from 'react';
import {
  Home,
  Wand2,
  LayoutTemplate,
  Mail,
  Bookmark,
  Film,
  ShieldCheck,
  Sparkles,
  Heart
} from 'lucide-react';
import { KhatLogo } from './KhatLogo';
import { getPendingPaymentRecords } from '../services/paymentService';

export const Sidebar = ({
  activeTab,
  onSelectTab,
  savedCount = 0,
  onOpenAdmin,
  currentUser = null,
  onOpenLogin = null,
  onLogout = null
}) => {
  const [pendingCount, setPendingCount] = useState(() => getPendingPaymentRecords().length);

  useEffect(() => {
    const handleUpdate = () => {
      setPendingCount(getPendingPaymentRecords().length);
    };
    window.addEventListener('khat:payment_updated', handleUpdate);
    return () => window.removeEventListener('khat:payment_updated', handleUpdate);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'animated-letters', label: 'Animated Letters', icon: Film, badge: 'New' },
    { id: 'my-letters', label: 'My Letters', icon: Mail, count: savedCount },
    { id: 'saved', label: 'Saved', icon: Bookmark }
  ];

  return (
    <>
      <aside className="hidden md:flex flex-col w-52 sm:w-56 bg-gradient-to-b from-[#5a051b] via-[#6e0d25] to-[#400311] text-[#fff0f2] justify-between p-3 sm:p-3.5 h-screen sticky top-0 border-r border-[#881030]/80 select-none shrink-0 shadow-2xl z-30 overflow-y-auto scrollbar-none relative">
      {/* Ambient Rose-Gold Lighting Accents */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-0 right-0 h-36 pointer-events-none opacity-25"
        style={{
          background: 'radial-gradient(ellipse at 30% 0%, rgba(248, 200, 206, 0.45), transparent 70%)'
        }}
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none opacity-20"
        style={{
          background: 'radial-gradient(ellipse at 70% 100%, rgba(255, 117, 140, 0.4), transparent 70%)'
        }}
      />

      {/* Top Header & Navigation */}
      <div className="relative z-10">
        {/* Brand Header with Khat Logo */}
        <div
          onClick={() => onSelectTab('home')}
          className="cursor-pointer mb-3.5 p-1.5 rounded-xl hover:bg-white/5 transition-all group border border-transparent hover:border-[#f8c8ce]/20"
        >
          <KhatLogo variant="dark-bg" size="small" showTagline={true} />
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs sm:text-[13px] transition-all duration-300 cursor-pointer ${isActive
                  ? 'bg-gradient-to-r from-[#fff5f6] via-[#fffdf9] to-[#fdeaea] text-[#6e0d25] shadow-md shadow-black/20 font-bold border border-[#f8c8ce]/80 translate-x-0.5'
                  : 'text-[#fce4e8]/85 hover:text-white hover:bg-white/10 hover:translate-x-0.5 font-medium'
                  }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${isActive
                      ? 'bg-[#fdeaea] border border-[#f8c8ce] text-[#9a0002] shadow-2xs'
                      : 'bg-white/5 border border-white/10 text-[#f8c8ce]'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-display tracking-tight text-[12.5px]">
                    {item.label}
                  </span>
                </div>

                <div className="flex items-center space-x-1">
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded-full font-bold ${isActive
                        ? 'bg-[#9a0002] text-white shadow-2xs'
                        : 'bg-white/15 text-[#ffe4e9] border border-white/15'
                        }`}
                    >
                      {item.count}
                    </span>
                  )}

                  {item.badge && (
                    <span
                      className={`text-[8.5px] px-1.5 py-0.2 rounded-full font-bold uppercase tracking-wider ${isActive
                        ? 'bg-[#9a0002] text-white shadow-2xs'
                        : 'bg-gradient-to-r from-[#ff4d6d] to-[#ff758c] text-white shadow-xs'
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9a0002] animate-pulse ml-0.5" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>

      </div>

      {/* Romantic Aesthetic Bottom Section */}
      <div className="pt-2.5 border-t border-[#881030]/60 text-center space-y-2 relative z-10">

        {/* User Account / Profile Section */}
        {currentUser && currentUser.isLoggedIn ? (
          <div className="p-2 rounded-xl bg-white/10 border border-[#f8c8ce]/30 flex items-center justify-between">
            <div className="flex items-center space-x-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#9a0002] to-[#ff758c] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-inner">
                {(currentUser.name || currentUser.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 text-left">
                <p className="text-[11px] font-bold text-white truncate leading-tight">
                  {currentUser.name || 'Creator'}
                </p>
                <p className="text-[9.5px] text-[#f8c8ce]/80 truncate">
                  {currentUser.email || currentUser.username}
                </p>
              </div>
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                className="text-[10px] text-[#f8c8ce] hover:text-white hover:underline cursor-pointer px-1 py-0.5"
                title="Log out"
              >
                Logout
              </button>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenLogin}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#fff5f6] to-[#fdeaea] text-[#6e0d25] font-bold text-xs shadow-md border border-[#f8c8ce]/80 hover:brightness-105 active:scale-98 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <span>Sign In / Register</span>
            <span className="text-[10px]">♥</span>
          </button>
        )}

        {/* Romantic Pasindida Note Card */}
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#450514]/90 via-[#58081c]/80 to-[#3b0411]/90 border border-[#f8c8ce]/35 shadow-md relative overflow-hidden group">
          <div className="absolute top-1 right-1.5 text-[11px] opacity-60 pointer-events-none">
            💌
          </div>
          <p className="font-handwritten text-[#ffe2e7] text-base sm:text-lg font-bold leading-tight tracking-wide drop-shadow-sm">
            Write something sweet for your pasindida💗🎀
          </p>
          <p className="text-[9.5px] font-serif italic text-[#f8c8ce]/80 mt-0.5">
            some feelings deserve forever
          </p>
        </div>

        {/* Signature & Brand Footer */}
        <div className="space-y-0.5 pt-0.5">
          <span className="text-[9px] uppercase tracking-widest text-[#f8c8ce]/60 font-body block font-medium">
            crafted with love
          </span>
          <p className="font-script text-lg sm:text-xl text-[#fde4cf] tracking-wide leading-none drop-shadow-xs">
            by Nirjari Purohit
          </p>
          <p className="text-[8.5px] text-[#f8c8ce]/50 uppercase tracking-widest font-mono pt-0.5">
            © 2026 Khat For You •
          </p>
        </div>
      </div>
    </aside>

    {/* Mobile Bottom Navigation Bar (Shown on mobile screens for browsing tabs, hidden on editor screens) */}
    {activeTab !== 'create' && activeTab !== 'animated-letters' && (
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-r from-[#5a051b]/95 via-[#6e0d25]/95 to-[#5a051b]/95 backdrop-blur-md border-t border-[#881030] flex items-center justify-around px-2 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.35)] select-none"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom, 0px))' }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`mobile-nav-btn flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative min-h-[48px] ${
                isActive
                  ? 'text-white font-bold'
                  : 'text-[#fce4e8]/75 hover:text-white font-medium'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all relative ${
                  isActive
                    ? 'bg-gradient-to-b from-[#fff5f6] to-[#fdeaea] text-[#6e0d25] shadow-md scale-105'
                    : 'text-[#f8c8ce]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.badge && (
                  <span className="absolute -top-1 -right-1.5 text-[8px] px-1 py-0.2 rounded-full font-bold uppercase bg-gradient-to-r from-[#ff4d6d] to-[#ff758c] text-white shadow-xs">
                    {item.badge}
                  </span>
                )}
                {item.count !== undefined && item.count > 0 && (
                  <span className="absolute -top-1 -right-1 text-[9px] px-1 rounded-full font-bold bg-[#9a0002] text-white shadow-xs">
                    {item.count}
                  </span>
                )}
              </div>
              <span className={`text-[10px] mt-0.5 tracking-tight ${isActive ? 'text-[#ffe2e7] font-bold' : 'text-[#fce4e8]/70'}`}>
                {item.label}
              </span>
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-[#f8c8ce] mt-0.5" />
              )}
            </button>
          );
        })}
      </nav>
    )}
  </>
  );
};
