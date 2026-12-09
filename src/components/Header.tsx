import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { BRAND_CONFIG } from '../../shared/brandConfig';
import {
  ShoppingBag,
  Heart,
  MessageSquare,
  PlusCircle,
  Search,
  User,
  ChevronDown,
  X,
  Grid2X2,
} from 'lucide-react';
import { NotificationsBell } from './NotificationsBell';
import { PWAInstallButton } from './PWAInstallButton';

export const Header: React.FC = () => {
  const {
    currentUser,
    openAuthModal,
    activeView,
    setActiveView,
    cartCount,
    wishlist,
    conversations,
    openQuickListModal,
    openProfile,
    openAccountSettings,
    searchQuery,
    setSearchQuery,
  } = useApp();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (ev: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(ev.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalUnreadMessages = conversations.reduce(
    (sum, c) => sum + (c.buyerId === currentUser?.id ? c.unreadBuyer : c.unreadSeller),
    0
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-[#111217]/90 backdrop-blur-xl border-b border-neutral-200/70 dark:border-[#27272A] transition-all duration-200">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-2.5 sm:gap-4 min-w-0">
        {/* 1. Brand Logo */}
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="flex items-center gap-2 group text-left shrink-0 active:scale-95 transition-transform"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-[#FFF4EC] to-[#F0FDF4] dark:from-[#1E2028] dark:to-[#15161C] border border-[#FFE0C7] dark:border-[#27272A] flex items-center justify-center p-1.5 shadow-xs">
            <img
              src="/shopit-logo.png"
              alt="Shop It"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="hidden sm:block">
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#111111] dark:text-white group-hover:text-[#FF6B00] transition-colors leading-none block">
              {BRAND_CONFIG.brandName}
            </span>
            <span className="text-[10px] font-medium text-[#71717A] dark:text-[#A1A1AA] block mt-0.5">
              Youth Marketplace
            </span>
          </div>
        </button>

        {/* 2. Search Bar */}
        <div className="flex-1 min-w-0 max-w-xl sm:mx-4">
          <div className="relative flex items-center h-10 sm:h-11 rounded-full overflow-hidden border border-neutral-200 dark:border-[#27272A] focus-within:border-[#FF6B00] focus-within:ring-2 focus-within:ring-[#FF6B00]/15 bg-[#F5F5F7] dark:bg-[#1E2028] transition-all">
            <span className="pl-3.5 text-[#71717A] dark:text-[#A1A1AA] shrink-0">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                if (activeView !== 'catalog' && activeView !== 'categories') {
                  setActiveView('catalog');
                }
              }}
              placeholder="Search beads, scents, bags..."
              aria-label="Search handmade products"
              className="w-full min-w-0 h-full px-2.5 bg-transparent text-xs sm:text-sm text-[#111111] dark:text-white placeholder-[#71717A] dark:placeholder-[#A1A1AA] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="pr-3 text-[#71717A] hover:text-[#111111] dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 3. Actions & Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Categories button on desktop */}
          <button
            type="button"
            onClick={() => setActiveView('categories')}
            className={`hidden md:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors ${
              activeView === 'categories'
                ? 'bg-[#111111] text-[#9FE870]'
                : 'bg-[#F5F5F7] dark:bg-[#1E2028] text-[#111111] dark:text-white hover:bg-[#FFF4EC]'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>Categories</span>
          </button>

          {/* Start Selling Button */}
          <button
            type="button"
            onClick={() => {
              if (!currentUser) openAuthModal('seller_register');
              else openQuickListModal();
            }}
            className="hidden md:flex items-center gap-1.5 px-4 py-2 btn-brand-primary text-xs"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Sell</span>
          </button>

          {/* Installable PWA App Button */}
          <PWAInstallButton compact />

          {/* Notifications & Messages */}
          {currentUser && <NotificationsBell />}
          {currentUser && (
            <button
              type="button"
              onClick={() => setActiveView('chat')}
              className="relative w-10 h-10 rounded-full bg-[#F5F5F7] dark:bg-[#1E2028] hover:bg-[#FFF4EC] dark:hover:bg-[#27272A] text-[#111111] dark:text-white flex items-center justify-center transition-colors shrink-0"
              title="Messages"
              aria-label="Messages"
            >
              <MessageSquare className="w-4 h-4 text-[#FF6B00]" />
              {totalUnreadMessages > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {totalUnreadMessages}
                </span>
              )}
            </button>
          )}

          {/* Wishlist (desktop, since mobile bottom nav has Wishlist) */}
          <button
            type="button"
            onClick={() => setActiveView('wishlist')}
            className="hidden md:flex relative w-10 h-10 rounded-full bg-[#F5F5F7] dark:bg-[#1E2028] hover:bg-[#FFF4EC] dark:hover:bg-[#27272A] text-[#111111] dark:text-white items-center justify-center transition-colors shrink-0"
            title="Wishlist"
            aria-label="Wishlist"
          >
            <Heart className="w-4 h-4 text-rose-500" />
            {wishlist.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#FF6B00] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Cart (desktop, since mobile bottom nav has Cart) */}
          <button
            type="button"
            onClick={() => setActiveView('cart')}
            className="hidden md:flex relative w-10 h-10 rounded-full bg-[#F5F5F7] dark:bg-[#1E2028] hover:bg-[#FFF4EC] dark:hover:bg-[#27272A] text-[#111111] dark:text-white items-center justify-center transition-colors shrink-0"
            title="My Bag"
            aria-label="My Bag"
          >
            <ShoppingBag className="w-4 h-4 text-[#FF6B00]" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#111111] text-[#9FE870] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          {/* Account / User Menu */}
          {currentUser ? (
            <div className="relative shrink-0" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                aria-label="Account menu"
                className="flex items-center gap-1.5 p-1 rounded-full bg-[#F5F5F7] dark:bg-[#1E2028] border border-neutral-200/70 dark:border-[#27272A] hover:border-[#FF6B00] transition-all"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-[#FFF4EC] text-[#FF6B00] font-bold flex items-center justify-center text-xs shrink-0">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover object-center" />
                  ) : (
                    <span>{(currentUser.name?.[0] || 'U').toUpperCase()}</span>
                  )}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#71717A] hidden sm:block mr-1" />
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-2xl shadow-xl py-2 z-50 text-xs text-[#111111] dark:text-white animate-modal-enter">
                  <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-[#27272A]">
                    <p className="font-bold truncate">{currentUser.displayName || currentUser.name}</p>
                    <p className="text-[11px] text-[#71717A] truncate">@{currentUser.profileSlug || currentUser.id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      openProfile(currentUser.profileSlug || currentUser.id);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028] font-semibold"
                  >
                    My Profile
                  </button>
                  {currentUser.role === 'seller' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        setActiveView('seller_dashboard');
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028] font-semibold text-[#FF6B00]"
                    >
                      Seller Studio
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setActiveView('orders');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028] font-semibold"
                  >
                    Orders &amp; Tracking
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setActiveView('wishlist');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028] font-semibold"
                  >
                    Saved Items
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      openAccountSettings();
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028] font-semibold border-t border-neutral-100 dark:border-[#27272A]"
                  >
                    Account Settings
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="flex items-center gap-1.5 px-3.5 py-2 btn-brand-dark text-xs shrink-0"
            >
              <User className="w-3.5 h-3.5" />
              <span>Log in</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
