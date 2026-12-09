import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = true }) => {
  const { canNativeInstall, canShowIosGuide, isInstalled, promptInstall } = usePWAInstall();
  const [showIosModal, setShowIosModal] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800/50">
        <CheckCircle2 className="w-3.5 h-3.5" />
        App Installed
      </span>
    );
  }

  if (!canNativeInstall && !canShowIosGuide) {
    return null;
  }

  const handleClick = async () => {
    if (canNativeInstall) {
      await promptInstall();
      return;
    }
    if (canShowIosGuide) {
      setShowIosModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Install Shop It on your phone"
        aria-label="Install Shop It app"
        className={
          compact
            ? 'flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] hover:bg-[#FFE6D1] dark:hover:bg-[#27272A] text-[#FF6B00] border border-[#FED7AA] dark:border-[#27272A] text-xs font-bold transition-colors shrink-0'
            : 'flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-extrabold hover:opacity-90 transition-opacity'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>Install App</span>
      </button>

      {showIosModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIosModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-2xl p-5 shadow-2xl space-y-4 animate-modal-enter"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FFF4EC] dark:bg-[#1E2028] border border-[#FED7AA] dark:border-[#27272A] flex items-center justify-center text-[#FF6B00]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#111111] dark:text-white">
                    Install Shop It
                  </h3>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                    Use Shop It like a native app on iPhone or iPad
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg text-[#71717A] hover:bg-[#F5F5F7] dark:hover:bg-[#1E2028]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-[#111111] dark:text-neutral-200">
              <li className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1E2028]">
                <span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Tap the <Share className="w-4 h-4 text-[#FF6B00] inline" /> <strong>Share</strong> button in Safari.
                </span>
              </li>
              <li className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1E2028]">
                <span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Scroll and tap <PlusSquare className="w-4 h-4 text-[#FF6B00] inline" /> <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-center gap-3 p-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1E2028]">
                <span className="w-6 h-6 rounded-full bg-[#FF6B00] text-white font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> in the top-right corner to finish installing.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs font-extrabold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
