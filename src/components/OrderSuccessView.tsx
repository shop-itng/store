import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatNaira } from '../utils/pricing';
import {
  Check,
  Package,
  ShoppingBag,
  ShieldCheck,
  Heart,
  Sparkles,
  ArrowRight,
  Clock,
  AlertTriangle,
  RefreshCw,
  Loader2,
  RotateCcw,
} from 'lucide-react';

export const OrderSuccessView: React.FC = () => {
  const {
    lastCompletedOrder,
    paymentVerification,
    verifyPaymentReference,
    orders,
    cart,
    setActiveView,
    openCheckoutModal,
  } = useApp();

  const status = paymentVerification?.status || (lastCompletedOrder ? 'paid' : 'verifying');
  const activeRef = paymentVerification?.reference || lastCompletedOrder?.reference || '';

  const matchedOrder =
    (lastCompletedOrder
      ? orders.find(o => o.id === lastCompletedOrder.orderId || o.paymentReference === lastCompletedOrder.reference)
      : paymentVerification?.orderId
      ? orders.find(o => o.id === paymentVerification.orderId)
      : null) || (status === 'paid' ? orders[0] : null) || null;

  const orderId =
    paymentVerification?.orderId ||
    lastCompletedOrder?.orderId ||
    matchedOrder?.id ||
    (activeRef ? activeRef.slice(-8) : 'Pending');

  const amountPaid =
    paymentVerification?.amountPaid ??
    lastCompletedOrder?.amountPaid ??
    matchedOrder?.grandTotal ??
    0;

  const formatOrderMethod = (raw?: string) => {
    const key = String(raw || '').trim().toLowerCase().replace(/^paystack_/, '');
    if (!key || key === 'online') return 'Paystack Checkout';
    const labels: Record<string, string> = {
      card: 'Card',
      bank_transfer: 'Bank Transfer',
      transfer: 'Bank Transfer',
      ussd: 'USSD',
      bank: 'Pay with Bank',
      opay: 'OPay',
      qr: 'Visa QR',
      apple_pay: 'Apple Pay',
      mobile_money: 'Mobile Money',
    };
    const formatted =
      labels[key] ||
      key
        .split('_')
        .filter(Boolean)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    return `Paystack (${formatted})`;
  };

  const paymentMethod =
    paymentVerification?.paymentMethod ||
    lastCompletedOrder?.paymentMethod ||
    formatOrderMethod(matchedOrder?.paymentMethod);

  const [isManualChecking, setIsManualChecking] = useState(false);

  useEffect(() => {
    if (status !== 'pending' || !activeRef) return;
    let attempts = 0;
    const maxAttempts = 12; // ~60 seconds of automatic checks for Bank Transfer / USSD
    const timer = window.setInterval(() => {
      attempts += 1;
      if (attempts > maxAttempts) {
        window.clearInterval(timer);
        return;
      }
      void verifyPaymentReference(activeRef, null, { silent: true });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [status, activeRef, verifyPaymentReference]);

  if (status === 'verifying') {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="rounded-[32px] bg-white dark:bg-[#15161C] border border-[#E4E4E7]/80 dark:border-[#27272A] shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] p-6 sm:p-9 text-center space-y-6 animate-fade-in-up">
          <div className="w-20 h-20 mx-auto rounded-full bg-[#FFF4EC] dark:bg-[#FF6B00]/15 flex items-center justify-center">
            <Loader2 className="w-9 h-9 text-[#FF6B00] animate-spin" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[#111111] dark:text-white tracking-tight">
              Confirming payment
            </h1>
            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto">
              Checking your Paystack transaction status. This takes just a moment.
            </p>
          </div>
          {activeRef && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAFAFA] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-mono text-[#52525B] dark:text-[#A1A1AA]">
              <span>Ref:</span>
              <strong className="text-[#111111] dark:text-white">{activeRef}</strong>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="rounded-[32px] bg-white dark:bg-[#15161C] border border-rose-200/80 dark:border-rose-900/50 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] p-6 sm:p-9 text-center space-y-6 animate-fade-in-up">
          <div className="w-20 h-20 mx-auto rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-900/60">
            <AlertTriangle className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-white tracking-tight">
              Payment not completed
            </h1>
            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto">
              {paymentVerification?.message ||
                'Your Paystack checkout did not finish. If you cancelled early, no payment was captured.'}
            </p>
          </div>

          {activeRef && (
            <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] p-4 text-left space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Reference</span>
                <span className="font-mono font-bold text-[#111111] dark:text-white truncate">
                  {activeRef}
                </span>
              </div>
              {amountPaid > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Order amount</span>
                  <span className="font-extrabold text-[#111111] dark:text-white tabular-nums">
                    {formatNaira(amountPaid)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                if (cart.length > 0) {
                  setActiveView('cart');
                  openCheckoutModal();
                } else {
                  setActiveView('orders');
                }
              }}
              className="flex-1 h-12 btn-brand-primary text-sm flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{cart.length > 0 ? 'Try Payment Again' : 'View My Orders'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="flex-1 h-12 btn-brand-dark text-sm flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-[#9FE870]" />
              <span>Back to Shop</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-14">
        <div className="rounded-[32px] bg-white dark:bg-[#15161C] border border-amber-200/80 dark:border-amber-900/50 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] p-6 sm:p-9 text-center space-y-6 animate-fade-in-up">
          <div className="w-20 h-20 mx-auto rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/60">
            <Clock className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-white tracking-tight">
              Payment pending confirmation
            </h1>
            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto">
              {paymentVerification?.message ||
                'Bank transfers and USSD payments can take a few moments to clear. Tap below to re-check status.'}
            </p>
          </div>

          {(activeRef || orderId) && (
            <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] p-4 text-left space-y-2.5 text-xs sm:text-sm">
              {paymentVerification?.orderId && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Order ID</span>
                  <span className="font-extrabold text-[#111111] dark:text-white tabular-nums">
                    #{paymentVerification.orderId}
                  </span>
                </div>
              )}
              {activeRef && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Reference</span>
                  <span className="font-mono font-bold text-[#111111] dark:text-white truncate">
                    {activeRef}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            {activeRef && (
              <button
                type="button"
                disabled={isManualChecking}
                onClick={async () => {
                  setIsManualChecking(true);
                  try {
                    await verifyPaymentReference(activeRef);
                  } finally {
                    setIsManualChecking(false);
                  }
                }}
                className="flex-1 h-12 btn-brand-primary text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${isManualChecking ? 'animate-spin' : ''}`} />
                <span>{isManualChecking ? 'Checking...' : 'Check Payment Status'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="flex-1 h-12 btn-brand-dark text-sm flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4 text-[#9FE870]" />
              <span>Track Order</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <div className="relative overflow-hidden rounded-[32px] bg-white dark:bg-[#15161C] border border-[#E4E4E7]/80 dark:border-[#27272A] shadow-[0_24px_60px_-20px_rgba(17,17,17,0.14)] p-6 sm:p-9 text-center space-y-6 animate-fade-in-up">
        {/* Subtle floating confetti/hearts */}
        <div aria-hidden="true" className="pointer-events-none relative h-4">
          <Sparkles className="w-4 h-4 text-[#FF6B00] absolute left-8 top-0 animate-confetti-float" />
          <Heart className="w-3.5 h-3.5 text-[#9FE870] fill-[#9FE870] absolute right-10 top-1 animate-confetti-float" />
          <Sparkles className="w-3 h-3 text-[#9FE870] absolute right-20 -top-2 animate-confetti-float" />
        </div>

        {/* Animated Checkmark */}
        <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#9FE870]/40 to-[#FF6B00]/20 blur-md" />
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#9FE870] to-[#7AD948] text-[#111111] flex items-center justify-center shadow-lg animate-check-pop">
            <Check className="w-10 h-10 stroke-[3]" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-white tracking-tight">
            Payment confirmed · Order placed
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto">
            {paymentVerification?.message ||
              'Your payment is confirmed and held safely until your handmade item arrives.'}
          </p>
        </div>

        {/* Order Receipt Summary */}
        <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] p-4 sm:p-5 text-left space-y-3 text-xs sm:text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Order ID</span>
            <span className="font-extrabold text-[#111111] dark:text-white tabular-nums">
              #{orderId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Amount paid</span>
            <span className="font-extrabold text-[#FF6B00] tabular-nums text-base">
              {amountPaid > 0 ? formatNaira(amountPaid) : 'Confirmed'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
            <span className="text-[#71717A] dark:text-[#A1A1AA] font-medium">Payment method</span>
            <span className="font-bold text-[#111111] dark:text-white truncate">
              {paymentMethod}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-[#166534] dark:text-[#9FE870] font-semibold bg-[#F0FDF4] dark:bg-[#052E16] px-4 py-2.5 rounded-2xl">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Buyer arranges delivery directly with the seller after confirmation.</span>
        </div>

        {cart.length > 0 && (
          <div className="rounded-2xl bg-[#FFF4EC] dark:bg-[#1E2028] border border-[#FED7AA] dark:border-[#FF6B00]/40 p-4 text-left space-y-2.5 text-xs">
            <p className="font-bold text-[#111111] dark:text-white">
              You still have {cart.reduce((s, i) => s + i.quantity, 0)} item(s) from another seller in your bag
            </p>
            <p className="text-[#52525B] dark:text-[#A1A1AA]">
              Each seller is paid separately so Paystack can settle their share directly to their bank.
            </p>
            <button
              type="button"
              onClick={() => setActiveView('cart')}
              className="w-full h-10 rounded-full bg-[#FF6B00] hover:bg-[#e56000] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Pay Next Seller in Bag ({cart.length})</span>
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={() => setActiveView('orders')}
            className="flex-1 h-12 btn-brand-dark text-sm flex items-center justify-center gap-2"
          >
            <Package className="w-4 h-4 text-[#9FE870]" />
            <span>Track Order</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="flex-1 h-12 btn-brand-primary text-sm flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue shopping</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
