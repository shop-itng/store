import React from 'react';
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
} from 'lucide-react';

export const OrderSuccessView: React.FC = () => {
  const {
    lastCompletedOrder,
    orders,
    setActiveView,
  } = useApp();

  const latestOrder =
    (lastCompletedOrder
      ? orders.find(o => o.id === lastCompletedOrder.orderId || o.paymentReference === lastCompletedOrder.reference)
      : null) || orders[0] || null;

  const orderId = lastCompletedOrder?.orderId || latestOrder?.id || 'Processing';
  const amountPaid = lastCompletedOrder?.amountPaid || latestOrder?.grandTotal || 0;
  const paymentMethod =
    lastCompletedOrder?.paymentMethod ||
    (latestOrder?.paymentMethod
      ? `Paystack (${latestOrder.paymentMethod.replace('paystack_', '').replace('_', ' ').toUpperCase()})`
      : 'Paystack');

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
            Order placed
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#A1A1AA] leading-relaxed max-w-sm mx-auto">
            Your payment is confirmed and held safely until your handmade item arrives.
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
