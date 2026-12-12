import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { VerificationTier } from '../types';

interface VerifiedSellerBadgeProps {
  isVerified?: boolean;
  tier?: VerificationTier;
  size?: 'xs' | 'sm';
  className?: string;
}

export const VerifiedSellerBadge: React.FC<VerifiedSellerBadgeProps> = ({
  isVerified,
  tier,
  size = 'xs',
  className = '',
}) => {
  const effectiveTier: VerificationTier =
    tier && tier !== 'none' ? tier : isVerified ? 'verified' : 'none';

  if (effectiveTier === 'none') return null;

  const isCac = effectiveTier === 'cac_verified';
  const label = isCac ? 'CAC Verified' : 'Verified seller';

  return (
    <span
      title={
        isCac
          ? 'CAC Business & Identity Verified Seller'
          : 'Identity Verified Seller on Shop It'
      }
      className={`inline-flex items-center gap-1 rounded-full font-bold whitespace-nowrap shrink-0 border ${
        size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${
        isCac
          ? 'bg-[#111111] text-[#9FE870] border-[#111111] dark:bg-[#9FE870] dark:text-[#111111] dark:border-[#9FE870]'
          : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-[#9FE870] dark:border-emerald-800'
      } ${className}`}
    >
      <ShieldCheck
        className={`${size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0`}
      />
      <span>{label}</span>
    </span>
  );
};
