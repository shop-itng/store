import React from 'react';
import { Order, OrderStatus } from '../types';
import {
  Check,
  Clock,
  ShieldCheck,
  Truck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  XCircle,
} from 'lucide-react';

interface OrderProgressTrackerProps {
  order?: Pick<
    Order,
    | 'id'
    | 'status'
    | 'createdAt'
    | 'confirmedAt'
    | 'packedAt'
    | 'shippedAt'
    | 'deliveredAt'
    | 'completedAt'
    | 'deliveryArea'
    | 'safeMeetingSpotName'
    | 'pickupPoint'
    | 'disputeReason'
    | 'packedPhotoUrl'
    | 'statusHistory'
  > | null;
  viewerRole?: 'buyer' | 'seller' | 'admin';
  paymentsEnabled?: boolean;
  compact?: boolean;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

interface StageDefinition {
  id: 'placed' | 'confirmed' | 'delivered' | 'completed';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  sublabel: string;
  timestamp?: string;
}

function formatShortTime(iso?: string): string | undefined {
  if (!iso) return undefined;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function resolveProgressState(
  status: OrderStatus,
  order: NonNullable<OrderProgressTrackerProps['order']>,
  viewerRole: 'buyer' | 'seller' | 'admin',
  paymentsEnabled: boolean
) {
  const deliveryTarget = order.deliveryArea || order.pickupPoint || 'Buyer arranged';
  const confirmedTimestamp =
    order.confirmedAt ||
    (status !== 'paid' && status !== 'pending_payment'
      ? order.packedAt || order.shippedAt
      : undefined);

  const stages: StageDefinition[] = [
    {
      id: 'placed',
      label: 'Placed',
      icon: Clock,
      sublabel: status === 'pending_payment' ? 'Awaiting Paystack payment' : 'Order placed & payment verified',
      timestamp: formatShortTime(order.createdAt),
    },
    {
      id: 'confirmed',
      label: 'Confirmed',
      icon: ShieldCheck,
      sublabel: confirmedTimestamp
        ? order.packedAt
          ? 'Seller confirmed & packed'
          : 'Seller confirmed order'
        : viewerRole === 'seller'
        ? 'Confirm order to start fulfillment'
        : 'Waiting for seller confirmation',
      timestamp: formatShortTime(confirmedTimestamp),
    },
    {
      id: 'delivered',
      label: 'Delivered',
      icon: Truck,
      sublabel: order.deliveredAt
        ? `Delivered to ${deliveryTarget}`
        : status === 'shipped'
        ? `Out for delivery toward ${deliveryTarget}`
        : 'Awaiting delivery handover',
      timestamp: formatShortTime(order.deliveredAt || order.shippedAt),
    },
    {
      id: 'completed',
      label: 'Completed',
      icon: CheckCircle2,
      sublabel:
        status === 'completed'
          ? paymentsEnabled
            ? 'Receipt confirmed · Escrow released'
            : 'Order marked completed'
          : status === 'delivered'
          ? 'Buyer confirms receipt to complete'
          : 'Awaiting completion',
      timestamp: formatShortTime(order.completedAt),
    },
  ];

  switch (status) {
    case 'pending_payment':
      return {
        stages,
        completedThroughIndex: -1,
        activeIndex: 0,
        headline: 'Awaiting Paystack Payment',
        detail: 'Complete Paystack checkout within 30 minutes to place this order.',
        isHalted: false as const,
      };
    case 'paid':
      return {
        stages,
        completedThroughIndex: 0,
        activeIndex: 1,
        headline: 'Placed · Awaiting Seller Confirmation',
        detail:
          viewerRole === 'seller'
            ? 'Payment verified. Confirm this order so the buyer knows you are preparing it.'
            : 'Your payment is verified and held securely while the seller confirms your order.',
        isHalted: false as const,
      };
    case 'confirmed':
    case 'packed':
    case 'shipped':
      return {
        stages,
        completedThroughIndex: 1,
        activeIndex: 2,
        headline:
          status === 'shipped'
            ? 'Confirmed · Out for Delivery'
            : status === 'packed'
            ? 'Confirmed · Packed'
            : 'Confirmed by Seller',
        detail:
          viewerRole === 'seller'
            ? 'Order confirmed. Hand over the item and mark Delivered using the buyer Handshake PIN.'
            : `Seller confirmed your order for ${deliveryTarget}. Inspect on arrival before marking delivered.`,
        isHalted: false as const,
      };
    case 'delivered':
      return {
        stages,
        completedThroughIndex: 2,
        activeIndex: 3,
        headline: 'Delivered · Confirm to Complete',
        detail:
          viewerRole === 'seller'
            ? 'Delivered! Waiting for buyer confirmation to release escrow to Available balance.'
            : 'Item delivered! Tap Confirm Completed once satisfied to release payment to the seller.',
        isHalted: false as const,
      };
    case 'completed':
      return {
        stages,
        completedThroughIndex: 3,
        activeIndex: 3,
        headline: paymentsEnabled ? 'Completed · Escrow Released' : 'Order Completed',
        detail: paymentsEnabled
          ? 'Delivery confirmed and payment released to the seller.'
          : 'Order delivered and marked complete.',
        isHalted: false as const,
      };
    case 'disputed': {
      const reachedStage = order.completedAt
        ? 3
        : order.deliveredAt
        ? 2
        : order.confirmedAt || order.packedAt || order.shippedAt
        ? 1
        : 0;
      return {
        stages,
        completedThroughIndex: Math.max(0, reachedStage - 1),
        activeIndex: reachedStage,
        headline: 'Dispute Open · Under Review',
        detail: order.disputeReason || 'Order is paused while moderation reviews both sides.',
        isHalted: 'disputed' as const,
      };
    }
    case 'refunded':
      return {
        stages,
        completedThroughIndex: 0,
        activeIndex: -1,
        headline: 'Order Refunded',
        detail: order.disputeReason || 'Payment has been returned to the buyer.',
        isHalted: 'refunded' as const,
      };
    case 'cancelled':
    default:
      return {
        stages,
        completedThroughIndex: -1,
        activeIndex: -1,
        headline: 'Order Cancelled',
        detail: order.disputeReason || 'This order was cancelled.',
        isHalted: 'cancelled' as const,
      };
  }
}

export const OrderProgressTracker: React.FC<OrderProgressTrackerProps> = ({
  order,
  viewerRole = 'buyer',
  paymentsEnabled = true,
  compact = false,
  isLoading = false,
  error = null,
  onRetry,
  className = '',
}) => {
  if (isLoading && !order) {
    return (
      <section aria-label="Loading order progress" className={`py-3 space-y-3 animate-pulse ${className}`}>
        <div className="h-3.5 w-44 rounded bg-neutral-200 dark:bg-[#27272A]" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map(idx => (
            <div key={idx} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-neutral-200 dark:bg-[#27272A]" />
              <div className="h-3 w-36 rounded bg-neutral-200 dark:bg-[#27272A]" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error && !order) {
    return (
      <section
        aria-label="Order progress error"
        className={`py-3 px-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/20 flex items-center justify-between gap-3 text-xs ${className}`}
      >
        <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1 rounded-full bg-white dark:bg-[#15161C] border border-rose-300 text-rose-800 font-bold shrink-0"
          >
            Retry
          </button>
        )}
      </section>
    );
  }

  if (!order || !order.status) {
    return (
      <section className={`py-3 text-xs text-[#71717A] dark:text-[#A1A1AA] ${className}`}>
        No order status available yet.
      </section>
    );
  }

  const state = resolveProgressState(order.status, order, viewerRole, paymentsEnabled);
  const { stages, completedThroughIndex, activeIndex, headline, detail, isHalted } = state;
  const isTerminalNegative = isHalted === 'cancelled' || isHalted === 'refunded';

  return (
    <section
      aria-label={`Order progress for ${order.id}`}
      className={`py-3 border-y border-neutral-100 dark:border-[#27272A] space-y-3 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isHalted === 'disputed' ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          ) : isHalted === 'refunded' ? (
            <RotateCcw className="w-4 h-4 text-rose-600 shrink-0" />
          ) : isHalted === 'cancelled' ? (
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
          )}
          <span className="text-xs font-extrabold text-[#111111] dark:text-white truncate">
            {headline}
          </span>
        </div>
      </div>

      {!compact && (
        <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
          {detail}
        </p>
      )}

      {/* Vertical Progress Timeline (4 Milestones, No Map, No Rider Card) */}
      {!isTerminalNegative && (
        <ol className="space-y-0 pt-1">
          {stages.map((stage, idx) => {
            const Icon = stage.icon;
            const isCompleted = order.status === 'completed' ? true : idx <= completedThroughIndex;
            const isCurrent = order.status !== 'completed' && idx === activeIndex;
            const isLast = idx === stages.length - 1;

            return (
              <li
                key={stage.id}
                aria-current={isCurrent ? 'step' : undefined}
                className="relative flex items-start gap-3 pb-4 last:pb-0"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[13px] top-7 bottom-0 w-0.5 ${
                      isCompleted ? 'bg-[#9FE870]' : 'bg-neutral-200 dark:bg-[#27272A]'
                    }`}
                  />
                )}

                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    isCompleted
                      ? 'bg-[#9FE870] text-[#111111]'
                      : isCurrent
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-neutral-100 dark:bg-[#1E2028] text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        isCompleted || isCurrent
                          ? 'text-[#111111] dark:text-white'
                          : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                    >
                      {stage.label}
                    </span>
                    {stage.timestamp && (
                      <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] tabular-nums">
                        {stage.timestamp}
                      </span>
                    )}
                  </div>
                  {!compact && (
                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                      {stage.sublabel}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {!compact && Array.isArray(order.statusHistory) && order.statusHistory.length > 0 && (
        <div className="pt-3 border-t border-neutral-100 dark:border-[#27272A] space-y-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA] block">
            Tracking Activity Log
          </span>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {[...order.statusHistory].reverse().map(entry => (
              <div
                key={entry.id}
                className="p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200/70 dark:border-[#27272A] text-[11px] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#111111] dark:text-white uppercase text-[10px]">
                    {entry.newStatus.replace('_', ' ')}
                    {entry.changedByName ? ` · ${entry.changedByName}` : ''}
                  </span>
                  <span className="text-[10px] text-[#71717A] dark:text-[#A1A1AA] tabular-nums shrink-0">
                    {formatShortTime(entry.createdAt)}
                  </span>
                </div>
                {entry.notes && (
                  <p className="text-[#52525B] dark:text-[#D4D4D8] leading-snug">{entry.notes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
