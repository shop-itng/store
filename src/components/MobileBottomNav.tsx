import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, Grid2X2, Heart, ShoppingBag, User } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const {
    activeView,
    setActiveView,
    cartCount,
    wishlist,
    currentUser,
    activeProfileSlug,
    openAuthModal,
    openProfile,
  } = useApp();

  const isOwnProfileActive =
    (activeView === 'profile' || activeView === 'seller_shop') &&
    Boolean(currentUser && (activeProfileSlug === currentUser.profileSlug || activeProfileSlug === currentUser.id));

  if (activeView === 'product_detail') {
    return null;
  }

  return (
    <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 pointer-events-none">
      <nav
        aria-label="Primary mobile navigation"
        className="pointer-events-auto mx-auto max-w-md rounded-full bg-white/95 dark:bg-[#15161C]/95 backdrop-blur-xl border border-neutral-200/80 dark:border-[#27272A] shadow-[0_14px_34px_-10px_rgba(17,17,17,0.22)] px-2 h-[60px]"
      >
        <div className="grid grid-cols-5 items-center h-full">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => {
              setActiveView('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-full transition-colors ${
              activeView === 'catalog'
                ? 'text-[#FF6B00] font-bold'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            <Home className="w-[19px] h-[19px]" />
            <span className="text-[10px] mt-0.5 leading-none">Home</span>
          </button>

          {/* 2. Categories */}
          <button
            type="button"
            onClick={() => {
              setActiveView('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-full transition-colors ${
              activeView === 'categories'
                ? 'text-[#FF6B00] font-bold'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            <Grid2X2 className="w-[19px] h-[19px]" />
            <span className="text-[10px] mt-0.5 leading-none">Categories</span>
          </button>

          {/* 3. Wishlist */}
          <button
            type="button"
            onClick={() => {
              setActiveView('wishlist');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-full transition-colors ${
              activeView === 'wishlist'
                ? 'text-[#FF6B00] font-bold'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            <div className="relative">
              <Heart className={`w-[19px] h-[19px] ${activeView === 'wishlist' ? 'fill-[#FF6B00]' : ''}`} />
              {wishlist.length > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length > 9 ? '9+' : wishlist.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 leading-none">Wishlist</span>
          </button>

          {/* 4. Cart */}
          <button
            type="button"
            onClick={() => {
              setActiveView('cart');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-full transition-colors ${
              activeView === 'cart'
                ? 'text-[#FF6B00] font-bold'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-[19px] h-[19px]" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#111111] dark:bg-[#9FE870] text-[#9FE870] dark:text-[#111111] text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 leading-none">Cart</span>
          </button>

          {/* 5. Profile */}
          <button
            type="button"
            onClick={() => {
              if (currentUser) {
                openProfile(currentUser.profileSlug || currentUser.id);
              } else {
                openAuthModal('login');
              }
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-full transition-colors ${
              isOwnProfileActive || activeView === 'account_settings'
                ? 'text-[#FF6B00] font-bold'
                : 'text-[#71717A] dark:text-[#A1A1AA]'
            }`}
          >
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name || 'Profile'}
                className={`w-5 h-5 rounded-full object-cover border ${
                  isOwnProfileActive ? 'border-[#FF6B00]' : 'border-neutral-300 dark:border-neutral-600'
                }`}
              />
            ) : (
              <User className="w-[19px] h-[19px]" />
            )}
            <span className="text-[10px] mt-0.5 leading-none">Profile</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
