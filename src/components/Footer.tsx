import React from 'react';
import { useApp } from '../context/AppContext';
import { OPERATOR_INFO, getTrustCopy } from '../../shared/trustAndLegalCopy';

export const Footer: React.FC = () => {
  const {
    setActiveView,
    openAuthModal,
    openProfile,
    openAccountSettings,
    currentUser,
    paymentsEnabled,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  const navigate = (view: Parameters<typeof setActiveView>[0]) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white dark:bg-[#0D0E12] border-t border-[#E4E4E7] dark:border-[#27272A] mt-10 pt-7 pb-24 md:pb-8 text-xs text-[#52525B] dark:text-[#A1A1AA] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Compact Brand + Support Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[#EFEFF2] dark:border-[#27272A]">
          <div className="flex items-center gap-2.5">
            <img
              src="/shopit-logo.png"
              alt="Shop It"
              className="w-8 h-8 rounded-xl object-contain shadow-xs shrink-0"
            />
            <div>
              <span className="text-base font-black text-[#111111] dark:text-white tracking-tight block leading-none">
                Shop It
              </span>
              <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] block mt-0.5">
                {OPERATOR_INFO.operatedByLine} · {trustCopy.footerTagline}
              </span>
            </div>
          </div>

          <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
            Support:{' '}
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="font-semibold text-[#111111] dark:text-white hover:text-[#FF6B00] transition-colors"
            >
              {OPERATOR_INFO.supportEmail}
            </button>
          </div>
        </div>

        {/* Compact 2-col Mobile / 4-col Desktop Link Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5">
          {/* Shop */}
          <div className="space-y-2">
            <span className="font-bold text-[#111111] dark:text-white uppercase tracking-wider text-[10px] block">
              Shop
            </span>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('catalog')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Marketplace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('categories')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('orders')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  {trustCopy.footerOrdersLinkLabel}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    if (currentUser) {
                      openProfile(currentUser.profileSlug || currentUser.id);
                    } else {
                      openAuthModal('login');
                    }
                  }}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  {currentUser ? 'My Profile' : 'Sign In / Profile'}
                </button>
              </li>
            </ul>
          </div>

          {/* Sell */}
          <div className="space-y-2">
            <span className="font-bold text-[#111111] dark:text-white uppercase tracking-wider text-[10px] block">
              Sell on Shop It
            </span>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <button
                  type="button"
                  onClick={() => openAuthModal('seller_register')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Open Youth Shop
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('seller-guide')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Seller Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('campus_logistics')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Campus Pickup Spots
                </button>
              </li>
            </ul>
          </div>

          {/* Help */}
          <div className="space-y-2">
            <span className="font-bold text-[#111111] dark:text-white uppercase tracking-wider text-[10px] block">
              Help
            </span>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('faq')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAccountSettings()}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Account Settings
                </button>
              </li>
            </ul>
          </div>

          {/* Legal & Trust */}
          <div className="space-y-2">
            <span className="font-bold text-[#111111] dark:text-white uppercase tracking-wider text-[10px] block">
              Legal &amp; Trust
            </span>
            <ul className="space-y-1.5 text-[11px]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('terms')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('privacy')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  {trustCopy.footerPrivacyLinkLabel}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('refunds')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Refund &amp; Dispute Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('prohibited-items')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  Prohibited Items
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('buyer-protection')}
                  className="hover:text-[#FF6B00] transition-colors font-medium text-left"
                >
                  {trustCopy.footerProtectionLinkLabel}
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Status Bar */}
        <div className="pt-4 border-t border-[#EFEFF2] dark:border-[#27272A] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
          <span className="font-semibold text-[#111111] dark:text-white text-center sm:text-left">
            {OPERATOR_INFO.copyrightLine} · Currency: Naira (₦)
          </span>
          <span className="text-[#166534] dark:text-[#9FE870] font-bold bg-[#DCFCE7] dark:bg-[#1E2028] px-2.5 py-0.5 rounded-full">
            {trustCopy.footerStatusPill}
          </span>
        </div>
      </div>
    </footer>
  );
};
