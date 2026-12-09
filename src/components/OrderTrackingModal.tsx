import React from 'react';
import { Order } from '../types';
import { formatNaira } from '../utils/pricing';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import {
  X,
  CheckCircle2,
  Camera,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { OrderProgressTracker } from './OrderProgressTracker';

interface Props {
  order: Order | null;
  onClose: () => void;
  onConfirmReceived?: (orderId: string) => void;
  onReportIssue?: (orderId: string) => void;
  viewerRole?: 'buyer' | 'seller' | 'admin';
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export const OrderTrackingModal: React.FC<Props> = ({
  order,
  onClose,
  onConfirmReceived,
  onReportIssue,
  viewerRole = 'buyer',
  isLoading = false,
  error = null,
  onRetry,
}) => {
  const { paymentsEnabled } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overflow-x-hidden animate-backdrop">
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-2xl relative sm:my-6 border border-neutral-200/70 dark:border-[#27272A] transition-colors animate-modal-enter max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-[#27272A] pb-3.5 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] text-[#FF6B00] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-[#111111] dark:text-white">
                  Order Tracking
                </h2>
                <span className="text-[11px] font-mono font-bold text-[#FF6B00] bg-[#FFF4EC] dark:bg-[#1E2028] px-2 py-0.5 rounded-full">
                  #{order.id}
                </span>
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                {trustCopy.receiptTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tracking"
            className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-[#1E2028]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Item Quick Summary */}
        <div className="p-3.5 bg-[#FAFAFA] dark:bg-[#1E2028] rounded-2xl flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            {order.items[0]?.image && (
              <img
                src={order.items[0].image}
                alt={order.items[0].title}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="font-bold text-[#111111] dark:text-white truncate">
                {order.items.map(i => `${i.quantity}x ${i.title}`).join(', ')}
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                {order.items[0]?.sellerShopName || 'Artisan Shop'}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="font-extrabold text-[#111111] dark:text-white tabular-nums">
              {formatNaira(order.grandTotal)}
            </span>
          </div>
        </div>

        {/* Vertical 4-Milestone Timeline */}
        <OrderProgressTracker
          order={order}
          viewerRole={viewerRole}
          paymentsEnabled={paymentsEnabled}
          isLoading={isLoading}
          error={error}
          onRetry={onRetry}
          className="border-t-0 pt-0"
        />

        {/* Packed photo preview if available */}
        {order.packedPhotoUrl && (
          <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-800/40 rounded-2xl flex items-center gap-3">
            <img
              src={order.packedPhotoUrl}
              alt="Packaging photo"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover shrink-0"
            />
            <div className="text-xs min-w-0">
              <span className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                <span>Packing Verification Photo</span>
              </span>
              <p className="text-[11px] text-blue-700 dark:text-blue-300 mt-0.5">
                Uploaded by the seller before dispatch.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 border-t border-neutral-100 dark:border-[#27272A] flex flex-wrap items-center justify-between gap-2.5">
          {order.status === 'delivered' && onConfirmReceived && (
            <button
              type="button"
              onClick={() => {
                onConfirmReceived(order.id);
                onClose();
              }}
              className="px-4 py-2.5 btn-brand-lime text-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm Completed</span>
            </button>
          )}

          {order.status !== 'completed' && order.status !== 'cancelled' && onReportIssue && (
            <button
              type="button"
              onClick={() => {
                onReportIssue(order.id);
                onClose();
              }}
              className="px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-full text-xs font-bold transition-all flex items-center gap-1 border border-rose-200 dark:border-rose-800/40"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Issue</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-5 py-2 bg-[#F4F4F5] dark:bg-[#1E2028] text-[#111111] dark:text-white text-xs font-bold rounded-full"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
