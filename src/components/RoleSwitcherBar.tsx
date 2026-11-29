import React from 'react';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import { ShieldCheck, MapPin, Zap, Lock, LogOut, User, Sun, Moon, Store } from 'lucide-react';

export const RoleSwitcherBar: React.FC = () => {
  const {
    currentUser,
    logout,
    lowDataMode,
    toggleLowDataMode,
    activeView,
    setActiveView,
    userLocation,
    openAuthModal,
    theme,
    toggleTheme,
    paymentsEnabled,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  return (
    <div className="bg-[#111111] text-[#A1A1AA] text-xs py-1.5 px-3 sm:px-6 border-b border-[#27272A] w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0 shrink">
          <span className="flex items-center gap-1.5 text-white font-semibold text-[10px] sm:text-[11px] min-w-0 truncate">
            <ShieldCheck className="w-3.5 h-3.5 text-[#9FE870] shrink-0" />
            <span className="hidden sm:inline truncate">{trustCopy.topBarBadgeLong}</span>
            <span className="sm:hidden truncate">{trustCopy.topBarBadgeShort}</span>
          </span>

          <span className="text-[#3F3F46] hidden md:inline">|</span>

          <span className="text-[#A1A1AA] text-[10px] sm:text-[11px] hidden md:flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
            <span className="truncate">
              {userLocation.area}, {userLocation.state}
            </span>
          </span>

          {currentUser?.role === 'admin' && (
            <span className="bg-[#FF6B00] text-white px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
              <Lock className="w-2.5 h-2.5" />
              <span>Admin</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {currentUser?.role === 'admin' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveView('admin')}
                className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-bold transition-all ${
                  activeView === 'admin'
                    ? 'bg-white text-[#111111]'
                    : 'text-white hover:text-[#9FE870]'
                }`}
              >
                Moderator
              </button>
              <button
                type="button"
                onClick={logout}
                className="text-[#A1A1AA] hover:text-white flex items-center gap-1 text-[10px] sm:text-[11px]"
                title="Log out"
              >
                <LogOut className="w-3 h-3" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          ) : currentUser?.role === 'seller' ? (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px]">
              <button
                type="button"
                onClick={() => setActiveView('seller_dashboard')}
                className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold transition-colors ${
                  activeView === 'seller_dashboard'
                    ? 'bg-[#FF6B00] text-white'
                    : 'bg-[#1E2028] text-[#9FE870] hover:text-white'
                }`}
              >
                <Store className="w-3 h-3" />
                <span>Studio</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="text-[#A1A1AA] hover:text-white text-[10px] sm:text-[11px] hidden sm:inline"
              >
                Log out
              </button>
            </div>
          ) : currentUser ? (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px]">
              <span className="text-white font-semibold max-w-[78px] sm:max-w-[130px] truncate">
                {currentUser.displayName || currentUser.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-[#A1A1AA] hover:text-white text-[10px] sm:text-[11px]"
              >
                Log out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="text-[#D4D4D8] hover:text-white font-semibold text-[10px] sm:text-[11px] flex items-center gap-1"
            >
              <User className="w-3 h-3 text-[#9FE870]" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold transition-all ${
              theme === 'dark'
                ? 'bg-[#1E2028] text-[#9FE870]'
                : 'text-[#D4D4D8] hover:text-white bg-[#18181B]'
            }`}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Night/Dark'} Mode`}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3 h-3 text-[#9FE870]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3 h-3 text-[#FF6B00]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleLowDataMode}
            className={`hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] transition-colors ${
              lowDataMode
                ? 'bg-[#18181B] text-[#9FE870] font-bold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Zap className="w-3 h-3 text-[#FF6B00]" />
            <span>{lowDataMode ? 'Low-Data: ON' : 'Save Data'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
