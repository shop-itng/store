import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { safeStorageGet, safeStorageSet } from '../utils/safeStorage';

const ONBOARDING_STORAGE_KEY = 'shopit_onboarding_seen_v1';
const SPLASH_SESSION_KEY = 'shopit_splash_shown_session_v1';

interface SplashOnboardingProps {
  onLoginClick: () => void;
}

function isDeepLinkUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.replace(/^\//, '').toLowerCase();
  if (path && path !== '/') return true;
  return Boolean(
    params.get('product') ||
    params.get('profile') ||
    params.get('shop') ||
    params.get('view') ||
    params.get('payment_ref') ||
    params.get('tx_ref') ||
    params.get('reference') ||
    params.get('code')
  );
}

export const SplashOnboarding: React.FC<SplashOnboardingProps> = ({ onLoginClick }) => {
  const [stage, setStage] = useState<'splash' | 'onboarding' | 'done'>(() => {
    if (typeof window === 'undefined' || isDeepLinkUrl()) return 'done';
    try {
      if (window.sessionStorage?.getItem(SPLASH_SESSION_KEY) === '1') {
        const seenOnboarding = safeStorageGet(ONBOARDING_STORAGE_KEY) === '1';
        return seenOnboarding ? 'done' : 'onboarding';
      }
    } catch {}
    return 'splash';
  });

  useEffect(() => {
    if (stage !== 'splash') return;
    const timer = setTimeout(() => {
      try {
        window.sessionStorage?.setItem(SPLASH_SESSION_KEY, '1');
      } catch {}
      const seenOnboarding = safeStorageGet(ONBOARDING_STORAGE_KEY) === '1';
      setStage(seenOnboarding ? 'done' : 'onboarding');
    }, 1050);
    return () => clearTimeout(timer);
  }, [stage]);

  const finishOnboarding = () => {
    safeStorageSet(ONBOARDING_STORAGE_KEY, '1');
    setStage('done');
  };

  if (stage === 'done') return null;

  if (stage === 'splash') {
    return (
      <div
        role="status"
        aria-label="Starting Shop It"
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF9F4] via-white to-[#F2FBF0] dark:from-[#0D0E12] dark:via-[#111218] dark:to-[#0F1712] px-6"
      >
        <div className="flex flex-col items-center gap-5 animate-pop-in">
          <div className="w-24 h-24 rounded-[28px] bg-white dark:bg-[#15161C] shadow-[0_20px_45px_-12px_rgba(255,107,0,0.28)] border border-[#FFE4CF] dark:border-[#27272A] flex items-center justify-center p-4">
            <img
              src="/shopit-logo.png"
              alt="Shop It"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111111] dark:text-white">
              Shop It
            </h1>
            <p className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
              Nigerian Youth Craft &amp; Style Marketplace
            </p>
          </div>
          <div className="w-40 h-1.5 rounded-full bg-[#F4F4F5] dark:bg-[#27272A] overflow-hidden">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-[#FF6B00] via-[#FF8533] to-[#9FE870] animate-splash-bar" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Shop It"
      className="fixed inset-0 z-[100] overflow-y-auto bg-gradient-to-b from-[#FFFDFB] via-white to-[#F7FBF5] dark:from-[#0D0E12] dark:via-[#111218] dark:to-[#0D1310] flex flex-col justify-between p-5 sm:p-8"
    >
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <img src="/shopit-logo.png" alt="Shop It" className="w-8 h-8 rounded-xl object-contain" />
          <span className="text-sm font-extrabold text-[#111111] dark:text-white">Shop It</span>
        </div>
        <button
          type="button"
          onClick={finishOnboarding}
          className="text-xs font-semibold text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white px-3 py-1.5 rounded-full"
        >
          Skip
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-auto py-6 space-y-6 animate-fade-in-up">
        <div className="relative rounded-[32px] overflow-hidden aspect-[4/3] shadow-[0_20px_50px_-15px_rgba(17,17,17,0.16)] bg-[#FFF4EC] dark:bg-[#15161C]">
          <img
            src="/images/onboarding_crafts.jpg"
            alt="Handmade beads, fragrance oils, crochet bags and campus crafts"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[#111111] text-[11px] font-bold backdrop-blur-md shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Made by Nigerian Youth</span>
            </span>
          </div>
        </div>

        <div className="text-center space-y-2.5 px-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] dark:text-white leading-tight">
            Handmade finds from makers near you
          </h2>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
            Shop unique beads, scents, crochet bags and custom fashion with protected Paystack checkout.
          </p>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto space-y-3 pb-2">
        <button
          type="button"
          onClick={finishOnboarding}
          className="w-full h-13 btn-brand-primary text-sm sm:text-base flex items-center justify-center gap-2"
        >
          <span>Get started</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-center gap-3 text-xs text-[#71717A] dark:text-[#A1A1AA]">
          <button
            type="button"
            onClick={() => {
              finishOnboarding();
              onLoginClick();
            }}
            className="font-semibold text-[#111111] dark:text-white hover:text-[#FF6B00] py-1.5"
          >
            Already have an account? Sign in
          </button>
        </div>

        <p className="text-[11px] text-center text-[#A1A1AA] flex items-center justify-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Escrow-protected Paystack payments across Nigeria</span>
        </p>
      </div>
    </div>
  );
};
