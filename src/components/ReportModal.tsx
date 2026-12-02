import React, { useState, useEffect } from 'react';
import { Flag, X, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { safeStorageGet } from '../utils/safeStorage';

export interface ReportTarget {
  targetType: 'product' | 'seller' | 'review' | 'chat' | 'chat_message';
  targetId: string;
  targetTitle: string;
}

interface Props {
  target: ReportTarget | null;
  isOpen: boolean;
  onClose: () => void;
  onReportSuccess?: () => void;
}

const REPORT_REASONS = [
  'Scam',
  'Fake product',
  'Abuse or harassment',
  'Inappropriate content',
  'Other',
] as const;

const TARGET_LABEL: Record<ReportTarget['targetType'], string> = {
  product: 'Product',
  seller: 'Seller Shop',
  review: 'Review',
  chat: 'Chat Conversation',
  chat_message: 'Chat Message',
};

export const ReportModal: React.FC<Props> = ({
  target,
  isOpen,
  onClose,
  onReportSuccess,
}) => {
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason(REPORT_REASONS[0]);
      setDetails('');
      setErrorMsg('');
      setIsSubmitted(false);
    }
  }, [isOpen, target?.targetId, target?.targetType]);

  if (!isOpen || !target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const token = safeStorageGet('shopit_session_token');
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}`, 'x-session-token': token } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          targetType: target.targetType,
          targetId: target.targetId,
          targetTitle: target.targetTitle,
          reporterEmail: reporterEmail.trim() || undefined,
          reason,
          details: details.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status) {
        setIsSubmitted(true);
        setTimeout(() => {
          setIsSubmitted(false);
          setDetails('');
          onReportSuccess?.();
          onClose();
        }, 2000);
      } else {
        setErrorMsg(data.message || 'Failed to submit report. Please try again.');
      }
    } catch {
      setErrorMsg('Network error submitting report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-backdrop">
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl relative sm:my-6 border border-[#E4E4E7] dark:border-[#27272A] transition-colors animate-modal-enter">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#27272A] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center border border-rose-200 dark:border-rose-800 shrink-0">
              <Flag className="w-4 h-4 text-rose-600" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">
                Report {TARGET_LABEL[target.targetType] || 'Item'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                Help keep Shop It honest, safe, and trusted
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-full hover:bg-slate-100 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#9FE870]/30 text-emerald-700 dark:text-[#9FE870] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">Report Submitted</h3>
            <p className="text-xs text-slate-600 dark:text-stone-300 max-w-xs mx-auto leading-relaxed">
              Thank you — our moderation team has received your report. Your identity is kept strictly private and is never shown to the reported person.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Target Card */}
            <div className="p-3 bg-[#FAFAFA] dark:bg-[#1E2028] rounded-2xl border border-neutral-200 dark:border-[#27272A]">
              <span className="text-[10px] text-slate-400 uppercase font-black tracking-wide block">
                Reporting
              </span>
              <p className="font-bold text-slate-900 dark:text-white text-xs truncate mt-0.5">
                {target.targetTitle}
              </p>
            </div>

            {/* Reason selector */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 block">
                Select a reason
              </label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full h-11 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-slate-900 dark:text-white font-semibold focus:border-[#FF6B00] outline-hidden text-xs"
              >
                {REPORT_REASONS.map(r => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Note */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 block">
                Short note (optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={details}
                onChange={e => setDetails(e.target.value)}
                placeholder="Add any extra context for our moderators..."
                className="w-full p-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-slate-900 dark:text-white focus:border-[#FF6B00] outline-hidden text-xs"
              />
            </div>

            {/* Optional Email */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 block">
                Contact email (optional, only for moderation follow-up)
              </label>
              <input
                type="email"
                value={reporterEmail}
                onChange={e => setReporterEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-slate-900 dark:text-white focus:border-[#FF6B00] outline-hidden text-xs"
              />
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA] bg-[#FAFAFA] dark:bg-[#1E2028] px-3 py-2 rounded-xl">
              <Lock className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              <span>Your identity is never disclosed to the reported user or seller.</span>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-[#27272A]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-slate-500 font-bold hover:text-slate-800 dark:hover:text-white rounded-full"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-black rounded-full transition-all shadow-md active:scale-95 flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Report'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
