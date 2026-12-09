import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order, OrderStatus } from '../types';
import { formatNaira } from '../utils/pricing';
import { checkLinksAndPhones } from '../utils/antiBypass';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import {
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Truck,
  ShieldCheck,
  Star,
  ArrowLeft,
  ChevronRight,
  Camera,
  MessageSquare,
  HelpCircle,
  CornerDownRight,
  ExternalLink,
  KeyRound,
  FileText,
} from 'lucide-react';
import { EscrowReceiptModal } from './EscrowReceiptModal';
import { OrderTrackingModal } from './OrderTrackingModal';
import { OrderProgressTracker } from './OrderProgressTracker';

export const OrdersView: React.FC = () => {
  const {
    orders,
    isOrdersLoading,
    ordersError,
    refreshOrders,
    confirmItemReceived,
    cancelOrder,
    updateOrderStatus,
    openDispute,
    submitOrderReview,
    setActiveView,
    openProduct,
    openProfile,
    notify,
    openChat,
    openReportProblemModal,
    paymentsEnabled,
    highlightedOrderId,
    setHighlightedOrderId,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  // Modal states for Dispute, Review, Safe Pass Receipt & Timeline Tracking
  const [selectedDisputeOrder, setSelectedDisputeOrder] = useState<Order | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [selectedReviewOrder, setSelectedReviewOrder] = useState<Order | null>(null);
  const [selectedReviewProductId, setSelectedReviewProductId] = useState<string>('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewValidationError, setReviewValidationError] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  // Return URL verification state (Part 1 Item 4)
  const [verifiedPaymentBanner, setVerifiedPaymentBanner] = useState<{
    reference: string;
    amount?: number;
    orderId?: string;
  } | null>(null);
  const [paymentVerifyError, setPaymentVerifyError] = useState<string | null>(null);

  const verifiedRefHandled = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const ref =
      urlParams.get('payment_ref') ||
      urlParams.get('tx_ref') ||
      urlParams.get('ref') ||
      urlParams.get('reference');
    const transactionId = urlParams.get('transaction_id');

    if (ref && verifiedRefHandled.current !== ref) {
      verifiedRefHandled.current = ref;
      const query = transactionId ? `?transaction_id=${encodeURIComponent(transactionId)}` : '';
      fetch(`/api/payments/verify/${encodeURIComponent(ref)}${query}`, {
        credentials: 'include',
      })
        .then(res => res.json())
        .then(data => {
          if (data.isPaid === true) {
            setPaymentVerifyError(null);
            setVerifiedPaymentBanner({
              reference: ref,
              amount: data.amountNaira,
              orderId: data.orderId,
            });
            void refreshOrders();
            notify('Payment confirmed via Paystack! Order verified.', 'success');
          } else if (data.expired) {
            setPaymentVerifyError('Your checkout window expired before payment settled.');
            notify('Your checkout window expired before payment settled. If you were debited, contact support with your reference.', 'error');
          } else if (data.message) {
            setPaymentVerifyError(data.message);
          }
        })
        .catch(() => {
          setPaymentVerifyError('Could not verify payment return reference right now. Please refresh your orders.');
        });
    }
  }, [notify, refreshOrders]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || orders.length === 0) return;
    const urlParams = new URLSearchParams(window.location.search);
    const trackId = urlParams.get('track') || urlParams.get('trackOrder');
    if (trackId) {
      const match = orders.find(o => o.id === trackId || o.id === `ORD-${trackId}`);
      if (match) {
        setTrackingOrder(match);
      }
    }
  }, [orders]);

  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');

  React.useEffect(() => {
    if (!highlightedOrderId || orders.length === 0) return;
    const match = orders.find(o => o.id === highlightedOrderId);
    if (!match) return;
    setActiveTab('all');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`order-card-${match.id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    const clearTimer = window.setTimeout(() => {
      setHighlightedOrderId(null);
    }, 5000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearTimer);
    };
  }, [highlightedOrderId, orders, setHighlightedOrderId]);

  const filteredOrders = orders.filter(ord => {
    if (activeTab === 'active') {
      return (
        ord.status === 'pending_payment' ||
        ord.status === 'paid' ||
        ord.status === 'confirmed' ||
        ord.status === 'packed' ||
        ord.status === 'shipped' ||
        ord.status === 'delivered'
      );
    }
    if (activeTab === 'completed') {
      return ord.status === 'completed' || ord.status === 'cancelled' || ord.status === 'refunded' || ord.status === 'disputed';
    }
    return true;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'pending_payment':
        return { label: 'Awaiting Payment', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'paid':
        return {
          label: paymentsEnabled ? 'Placed · Paid' : 'Placed',
          color: 'bg-blue-50 text-blue-800 border-blue-200',
        };
      case 'confirmed':
        return {
          label: 'Confirmed by Seller',
          color: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
        };
      case 'packed':
        return { label: 'Packed', color: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'shipped':
        return { label: 'Out for delivery', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      case 'delivered':
        return { label: 'Delivered · Confirm receipt', color: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold' };
      case 'completed':
        return {
          label: 'Completed',
          color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'refunded':
        return { label: 'Refunded', color: 'bg-rose-50 text-rose-800 border-rose-200' };
      case 'cancelled':
        return { label: 'Cancelled & Refunded', color: 'bg-rose-50 text-rose-800 border-rose-200' };
      case 'disputed':
        return {
          label: paymentsEnabled ? 'Disputed · Payout Paused' : 'Disputed · Under Review',
          color: 'bg-rose-100 text-rose-900 border-rose-300 font-bold',
        };
    }
  };

  const handleDisputeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDisputeOrder) return;
    openDispute(selectedDisputeOrder.id, disputeReason);
    setSelectedDisputeOrder(null);
    setDisputeReason('');
  };

  const openReviewModal = (order: Order) => {
    const reviewedSet = new Set(order.reviewedProductIds || []);
    const firstUnreviewed =
      order.items.find(it => !reviewedSet.has(it.productId)) || order.items[0];
    setSelectedReviewOrder(order);
    setSelectedReviewProductId(firstUnreviewed?.productId || '');
    setReviewRating(5);
    setReviewComment('');
    setReviewValidationError(null);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReviewOrder) return;
    const targetProductId =
      selectedReviewProductId || selectedReviewOrder.items[0]?.productId || '';
    if (!targetProductId) return;

    const bypassCheck = checkLinksAndPhones(reviewComment);
    if (bypassCheck.blocked) {
      const msg =
        bypassCheck.reason ||
        'Reviews cannot contain links, email addresses, or phone numbers.';
      setReviewValidationError(msg);
      notify(msg, 'error');
      return;
    }

    setReviewValidationError(null);
    setIsSubmittingReview(true);
    try {
      const ok = await submitOrderReview(
        selectedReviewOrder.id,
        targetProductId,
        reviewRating,
        reviewComment.trim()
      );
      if (!ok) return;
      setSelectedReviewOrder(null);
      setReviewComment('');
      setSelectedReviewProductId('');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10 space-y-6 min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => setActiveView('catalog')}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors mb-2 min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Marketplace</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#111111] dark:text-white">
            {trustCopy.ordersHeaderTitle}
          </h1>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
            {trustCopy.ordersHeaderSubtitle}
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 bg-white dark:bg-[#15161C] p-1.5 rounded-full self-start sm:self-auto text-xs border border-neutral-200/80 dark:border-[#27272A] max-w-full overflow-x-auto">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-[#111111] text-[#9FE870]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            All ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all whitespace-nowrap ${
              activeTab === 'active'
                ? 'bg-[#111111] text-[#9FE870]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            In Progress
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-3.5 py-1.5 rounded-full font-bold transition-all whitespace-nowrap ${
              activeTab === 'completed'
                ? 'bg-[#111111] text-[#9FE870]'
                : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
            }`}
          >
            Past Orders
          </button>
        </div>
      </div>

      {/* Return URL Verified Payment Banner */}
      {verifiedPaymentBanner && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-3xl p-4 sm:p-5 flex items-start justify-between gap-3 animate-fade-in-up">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <span className="font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider text-[10px] bg-emerald-100 dark:bg-emerald-900/50 px-2.5 py-0.5 rounded-full">
                Payment Verified by Paystack
              </span>
              <h3 className="font-bold text-sm text-[#111111] dark:text-white">
                Transaction Confirmed · Payment Recorded
              </h3>
              <p className="text-[#52525B] dark:text-neutral-300">
                Reference: <code className="font-mono bg-white dark:bg-neutral-800 px-1.5 py-0.5 rounded">{verifiedPaymentBanner.reference}</code>
                {verifiedPaymentBanner.orderId && ` · Order #${verifiedPaymentBanner.orderId}`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setVerifiedPaymentBanner(null)}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white p-1"
          >
            ✕
          </button>
        </div>
      )}

      {paymentVerifyError && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{paymentVerifyError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPaymentVerifyError(null);
              void refreshOrders();
            }}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#15161C] border border-amber-300 dark:border-amber-700 font-bold shrink-0"
          >
            Refresh Orders
          </button>
        </div>
      )}

      {ordersError && orders.length > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{ordersError}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshOrders()}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#15161C] border border-rose-300 dark:border-rose-700 font-bold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Orders List */}
      {isOrdersLoading && orders.length === 0 ? (
        <div className="space-y-4">
          {[0, 1].map(idx => (
            <div
              key={idx}
              className="bg-white dark:bg-[#15161C] rounded-2xl border border-slate-200 dark:border-[#27272A] p-5 sm:p-6 space-y-4 animate-pulse"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#27272A] pb-3">
                <div className="h-3.5 w-36 rounded bg-slate-200 dark:bg-[#27272A]" />
                <div className="h-5 w-24 rounded bg-slate-200 dark:bg-[#27272A]" />
              </div>
              <OrderProgressTracker isLoading />
              <div className="flex items-center gap-3 pt-1">
                <div className="w-16 h-16 rounded-xl bg-slate-200 dark:bg-[#27272A]" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-48 rounded bg-slate-200 dark:bg-[#27272A]" />
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-[#27272A]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : ordersError && orders.length === 0 ? (
        <div className="bg-white dark:bg-[#15161C] rounded-2xl border border-rose-200 dark:border-rose-900/60 p-8 sm:p-10 text-center max-w-md mx-auto space-y-4">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Could not load your orders</h2>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA]">{ordersError}</p>
          </div>
          <button
            type="button"
            onClick={() => void refreshOrders()}
            className="px-5 py-2.5 bg-[#FF6B00] text-[#111111] border-2 border-[#111111] text-xs font-black rounded-xl hover:bg-[#ff7a1a] transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="space-y-6">
          {filteredOrders.map((order, idx) => {
            const badge = getStatusBadge(order.status);
            const isCancellable = order.status === 'paid';
            const isDelivered = order.status === 'delivered';
            const isCompleted = order.status === 'completed';
            const canReviewOrder = isDelivered || isCompleted;
            const reviewedSet = new Set(order.reviewedProductIds || []);
            const distinctItems = Array.from(
              new Map(order.items.map(it => [it.productId, it])).values()
            );
            const unreviewedItems =
              order.hasReview && reviewedSet.size === 0
                ? []
                : distinctItems.filter(it => !reviewedSet.has(it.productId));
            const allItemsReviewed =
              canReviewOrder && distinctItems.length > 0 && unreviewedItems.length === 0;

            return (
              <div
                key={order.id}
                id={`order-card-${order.id}`}
                style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                className={`card-lift card-stagger bg-white dark:bg-[#15161C] rounded-2xl border overflow-hidden shadow-xs space-y-4 p-5 sm:p-6 transition-all ${
                  highlightedOrderId === order.id
                    ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30'
                    : 'border-slate-200 dark:border-[#27272A]'
                }`}
              >
                {/* Order Top Bar: Reference & Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#27272A]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white font-mono tracking-wide">
                      {order.id}
                    </span>
                    <span className="text-slate-400 dark:text-[#71717A] text-xs">·</span>
                    <span className="text-xs text-slate-500 dark:text-[#A1A1AA] font-mono-numbers">
                      {new Date(order.createdAt).toLocaleDateString('en-NG', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-md border font-medium ${badge.color}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                {/* Live Order Progress Tracker */}
                <OrderProgressTracker order={order} viewerRole="buyer" paymentsEnabled={paymentsEnabled} />

                {/* Handshake PIN for Campus Handover */}
                {order.status !== 'cancelled' && order.status !== 'completed' && (
                  <div className="p-3 bg-orange-50 dark:bg-[#1E2028] border border-orange-200 dark:border-[#FF6B00]/30 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#FF6B00] shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">Delivery Handshake PIN:</span>
                        <p className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">
                          Show this 4-digit code to the seller or runner at your campus pickup spot upon craft inspection to complete the order.
                        </p>
                      </div>
                    </div>
                    <div className="px-3 py-1 bg-white dark:bg-[#15161C] border border-orange-300 dark:border-[#FF6B00] rounded-lg font-mono-numbers font-extrabold text-sm text-[#FF6B00] tracking-widest shadow-xs shrink-0">
                      {order.handshakeOtp || 'Pending'}
                    </div>
                  </div>
                )}

                {/* Packed Proof Photo (Seller uploaded before dispatch!) */}
                {order.packedPhotoUrl && (
                  <div className="p-3 bg-slate-50 dark:bg-[#1E2028] border border-slate-200 dark:border-[#27272A] rounded-2xl flex items-center gap-3 text-xs">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-[#27272A] overflow-hidden shrink-0 border border-slate-300 dark:border-[#3F3F46]">
                      <img
                        src={order.packedPhotoUrl}
                        alt="Proof of packing"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5 text-slate-600 dark:text-[#A1A1AA] shrink-0" />
                        <span>Seller Packaging Verification</span>
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">
                        Uploaded by seller prior to dispatch as proof of complete order.
                      </p>
                    </div>
                  </div>
                )}

                {/* Disputed Notice (if applicable) */}
                {order.status === 'disputed' && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-start gap-2 text-xs text-rose-950 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Dispute Under Review: </strong>
                      {order.disputeReason || 'Buyer reported an issue with this handmade order.'}{' '}
                      {paymentsEnabled
                        ? 'Payment release is paused while moderation reviews the case.'
                        : 'Order review is in progress with moderation.'}
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="space-y-3 pt-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex gap-3 text-xs items-center">
                      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-[#1E2028] overflow-hidden shrink-0 border border-slate-200 dark:border-[#27272A]">
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4
                          onClick={() => openProduct(item.productId)}
                          className="font-bold text-slate-900 dark:text-white hover:underline cursor-pointer truncate"
                        >
                          {item.title}
                        </h4>
                        <div className="text-[11px] text-slate-500 dark:text-[#A1A1AA] mt-0.5 truncate">
                          Shop:{' '}
                          <span
                            onClick={() => openProfile(item.sellerId)}
                            className="font-medium text-slate-700 dark:text-neutral-200 hover:underline cursor-pointer"
                          >
                            {item.sellerShopName}
                          </span>{' '}
                          · {item.deliveryMethod === 'pickup' ? 'Pickup' : 'Buyer arranged'}
                        </div>
                        {(item.selectedColor || item.customNameText) && (
                          <div className="text-[11px] text-emerald-800 dark:text-[#9FE870] font-medium mt-0.5">
                            {item.selectedColor && `Color: ${item.selectedColor} `}
                            {item.customNameText && `· Name: "${item.customNameText}"`}
                          </div>
                        )}
                        <div className="text-xs font-mono-numbers font-bold text-slate-800 dark:text-white mt-1 tabular-nums">
                          {item.quantity} × {formatNaira(item.displayPrice)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Delivery details and Receipt Summary */}
                <div className="pt-3 border-t border-slate-100 dark:border-[#27272A] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#A1A1AA]">
                  <div className="min-w-0">
                    <span>Delivery Location: </span>
                    <strong className="text-slate-800 dark:text-white break-words">{order.deliveryArea}</strong>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <span>{paymentsEnabled ? 'Total Paid: ' : 'Order Total: '}</span>
                    <strong className="text-base text-slate-900 dark:text-white font-mono-numbers tabular-nums">
                      {formatNaira(order.grandTotal)}
                    </strong>
                  </div>
                </div>

                {/* Action Buttons: Confirm Received, Cancel, Dispute, Review */}
                <div className="pt-3 border-t border-slate-100 dark:border-[#27272A] flex flex-wrap items-center justify-start sm:justify-end gap-2">
                  {/* Cancel Order (Allowed before seller packs) */}
                  {isCancellable && (
                    <button
                      onClick={() => cancelOrder(order.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full transition-colors border border-rose-200 dark:border-rose-800 min-h-[38px]"
                    >
                      Cancel Order
                    </button>
                  )}

                  {/* Track Order Timeline Button */}
                  <button
                    type="button"
                    onClick={() => setTrackingOrder(order)}
                    className="px-4 py-2 text-xs font-bold text-stone-900 dark:text-white bg-[#9FE870]/25 hover:bg-[#9FE870]/40 rounded-full transition-all border border-[#9FE870]/60 flex items-center gap-1.5 min-h-[38px]"
                  >
                    <Truck className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Track Timeline</span>
                  </button>

                  {/* Safe Pass & Official Receipt */}
                  <button
                    type="button"
                    onClick={() => setSelectedReceiptOrder(order)}
                    className="px-4 py-2 text-xs font-bold text-stone-900 dark:text-white bg-white dark:bg-[#1E2028] hover:bg-stone-50 dark:hover:bg-[#27272A] rounded-full transition-all border border-stone-200 dark:border-[#27272A] shadow-2xs flex items-center gap-1.5 min-h-[38px]"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Order Receipt</span>
                  </button>

                  {/* Chat with Seller */}
                  <button
                    onClick={() => openChat(undefined, { orderId: order.id, sellerId: order.items[0]?.sellerId })}
                    className="px-4 py-2 text-xs font-bold text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028] rounded-full transition-all border border-[#E4E4E7] dark:border-[#27272A] flex items-center gap-1.5 min-h-[38px]"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Chat Seller</span>
                  </button>

                  {/* Report Problem / Dispute */}
                  {order.status !== 'cancelled' && order.status !== 'disputed' && (
                    <button
                      onClick={() => openReportProblemModal(order.id)}
                      className="px-3.5 py-2 text-xs font-bold text-stone-600 dark:text-[#A1A1AA] hover:text-red-700 hover:bg-red-50 dark:hover:bg-rose-950/30 rounded-full transition-colors min-h-[38px]"
                    >
                      Report Problem
                    </button>
                  )}

                  {/* Buyer mark as delivered once seller has confirmed */}
                  {(order.status === 'confirmed' || order.status === 'packed' || order.status === 'shipped') && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'delivered')}
                      className="px-4 py-2 bg-[#111111] hover:bg-[#27272A] dark:bg-white dark:text-[#111111] dark:hover:bg-neutral-200 text-white text-xs font-black rounded-full transition-all shadow-xs flex items-center gap-1.5 min-h-[40px]"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Mark as Delivered</span>
                    </button>
                  )}

                  {/* Confirm Item Received / Complete Order Button */}
                  {isDelivered && (
                    <button
                      onClick={() => confirmItemReceived(order.id)}
                      className="px-4 py-2 bg-[#9FE870] hover:bg-[#aef084] text-[#111111] text-xs font-black rounded-full transition-all shadow-xs flex items-center gap-1.5 min-h-[40px]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#111111]" />
                      <span>{paymentsEnabled ? 'Confirm Completed · Release Payment' : 'Confirm Completed'}</span>
                    </button>
                  )}

                  {/* Leave Review (Allowed once delivered or completed, once per order item) */}
                  {canReviewOrder && unreviewedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(order)}
                      className="px-4 py-2 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white text-xs font-black rounded-full transition-all shadow-sm flex items-center gap-1.5 min-h-[40px]"
                    >
                      <Star className="w-3.5 h-3.5 text-white fill-white" />
                      <span>
                        {reviewedSet.size > 0
                          ? `Rate Next Item (${unreviewedItems.length} left)`
                          : 'Leave Review'}
                      </span>
                    </button>
                  )}

                  {allItemsReviewed && (
                    <span className="text-xs text-emerald-800 dark:text-[#9FE870] font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#9FE870]" />
                      <span>Review Submitted</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-slate-200 dark:border-[#27272A] p-10 sm:p-12 text-center max-w-md mx-auto space-y-4">
          <Package className="w-12 h-12 text-slate-300 dark:text-[#52525B] mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">No orders found</h2>
          <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
            You don&apos;t have any orders in this tab. Start browsing handmade waist beads and dorm fragrances!
          </p>
          <button
            onClick={() => setActiveView('catalog')}
            className="px-5 py-2.5 btn-brand-dark text-xs"
          >
            Explore Marketplace
          </button>
        </div>
      )}

      {/* Dispute Modal */}
      {selectedDisputeOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-t-[28px] sm:rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Open Dispute on Order #{selectedDisputeOrder.id}
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA]">
              {paymentsEnabled
                ? 'Held funds do not release while a dispute is open. Our moderation team will review details from both sides.'
                : 'Our moderation team will review details from both sides.'}
            </p>
            <form onSubmit={handleDisputeSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                  What is the issue with your item?
                </label>
                <textarea
                  rows={3}
                  required
                  value={disputeReason}
                  onChange={e => setDisputeReason(e.target.value)}
                  placeholder="e.g. Scent oil bottle arrived leaked, or bead sizing is wrong..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDisputeOrder(null)}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 text-white font-bold rounded-full hover:bg-rose-700"
                >
                  Submit Dispute
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal (Verified buyer only: delivered/completed, once per order item) */}
      {selectedReviewOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] rounded-t-[28px] sm:rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Rate Your Delivered Item
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA]">
              Your verified rating helps buyers choose trusted shops. Links and phone numbers are blocked.
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
              {(() => {
                const reviewedSet = new Set(selectedReviewOrder.reviewedProductIds || []);
                const distinctItems = Array.from(
                  new Map(selectedReviewOrder.items.map(it => [it.productId, it])).values()
                );
                const unreviewedItems = distinctItems.filter(it => !reviewedSet.has(it.productId));
                if (distinctItems.length <= 1) {
                  const single = distinctItems[0];
                  return single ? (
                    <div className="p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200 dark:border-[#27272A] flex items-center gap-2.5">
                      <img src={single.image} alt={single.title} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">{single.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A1A1AA] truncate">{single.sellerShopName}</p>
                      </div>
                    </div>
                  ) : null;
                }
                return (
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                      Select item to review ({unreviewedItems.length} remaining)
                    </label>
                    <select
                      value={selectedReviewProductId}
                      onChange={e => setSelectedReviewProductId(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#FF6B00]"
                    >
                      {unreviewedItems.map(it => (
                        <option key={it.productId} value={it.productId}>
                          {it.title} ({it.sellerShopName})
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })()}

              <div>
                <label className="font-semibold text-slate-700 dark:text-neutral-200 block mb-1">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating
                            ? 'text-amber-500 fill-amber-400'
                            : 'text-slate-300 dark:text-neutral-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold font-mono-numbers text-slate-800 dark:text-white ml-2">
                    {reviewRating} of 5 stars
                  </span>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                  Your Review
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={e => {
                    const nextVal = e.target.value;
                    setReviewComment(nextVal);
                    const check = checkLinksAndPhones(nextVal);
                    setReviewValidationError(check.blocked ? (check.reason || 'Links and phone numbers are not allowed.') : null);
                  }}
                  placeholder="Share how the item looked, fit, and arrived..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
                {reviewValidationError && (
                  <p className="mt-1.5 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{reviewValidationError}</span>
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedReviewOrder(null);
                    setReviewValidationError(null);
                  }}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview || Boolean(reviewValidationError)}
                  className="px-5 py-2 btn-brand-primary font-bold disabled:opacity-50"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Post Verified Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Escrow Safe Pass & Digital Receipt Modal */}
      <EscrowReceiptModal
        order={selectedReceiptOrder}
        isOpen={!!selectedReceiptOrder}
        onClose={() => setSelectedReceiptOrder(null)}
      />

      {/* Live Order Tracking Timeline Modal */}
      <OrderTrackingModal
        order={trackingOrder ? (orders.find(o => o.id === trackingOrder.id) || trackingOrder) : null}
        onClose={() => setTrackingOrder(null)}
        onConfirmReceived={confirmItemReceived}
        onReportIssue={openReportProblemModal}
        isLoading={isOrdersLoading}
        error={ordersError}
        onRetry={() => void refreshOrders()}
      />
    </div>
  );
};
