import React, { useState } from 'react';
import { Product } from '../types';
import { useApp } from '../context/AppContext';
import { formatNaira } from '../utils/pricing';
import { Heart, Star, ImageOff } from 'lucide-react';
import { VerifiedSellerBadge } from './VerifiedSellerBadge';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, index = 0 }) => {
  const {
    openProduct,
    wishlist,
    toggleWishlist,
    lowDataMode,
    getSellerById,
  } = useApp();
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const isWishlisted = wishlist.includes(product.id);
  const seller = getSellerById(product.sellerId);
  const isVerified = Boolean(
    product.sellerBadges?.includes('verified') ||
      (product.sellerVerificationTier && product.sellerVerificationTier !== 'none') ||
      seller?.isVerifiedSeller ||
      seller?.badges?.includes('verified')
  );
  const verificationTier =
    product.sellerVerificationTier && product.sellerVerificationTier !== 'none'
      ? product.sellerVerificationTier
      : seller?.verificationTier;
  const sellerMissingPayout =
    product.hasPayoutAccount === false || seller?.hasPayoutAccount === false;

  const mainImage = product.images[0] || '';
  const hasDiscount =
    typeof product.compareAtPrice === 'number' &&
    product.compareAtPrice > product.displayPrice;
  const discountPct = hasDiscount && product.compareAtPrice
    ? Math.round(((product.compareAtPrice - product.displayPrice) / product.compareAtPrice) * 100)
    : 0;

  return (
    <article
      onClick={() => openProduct(product.id)}
      style={{ animationDelay: `${Math.min(index * 40, 320)}ms` }}
      className="group card-lift card-stagger min-w-0 w-full bg-white dark:bg-[#15161C] rounded-3xl border border-neutral-200/70 dark:border-[#27272A] overflow-hidden cursor-pointer hover:border-[#FF6B00]/60 dark:hover:border-[#FF6B00] flex flex-col h-full shadow-[0_6px_20px_-10px_rgba(17,17,17,0.08)]"
    >
      {/* Large Rounded Image */}
      <div className="p-2 pb-0">
        <div className="relative aspect-square w-full rounded-2xl bg-[#F4F4F5] dark:bg-[#1E2028] overflow-hidden">
          {!lowDataMode && !imageError && mainImage && !imageLoaded && (
            <div className="absolute inset-0 skeleton-shimmer z-0" />
          )}

          {lowDataMode ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-[#F4F4F5] dark:bg-[#1E2028] text-[#71717A] dark:text-[#A1A1AA] text-center">
              <span className="text-xs font-semibold text-[#111111] dark:text-white line-clamp-2">{product.title}</span>
              <span className="text-[10px] text-[#FF6B00] font-bold mt-1">Low-Data Preview</span>
            </div>
          ) : !imageError && mainImage ? (
            <img
              src={mainImage}
              alt={product.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
              className={`w-full h-full object-cover object-center transition-all duration-300 group-hover:scale-105 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#F4F4F5] dark:bg-[#1E2028] p-4 text-[#A1A1AA]">
              <ImageOff className="w-6 h-6 mb-1 stroke-1" />
              <span className="text-[11px] font-semibold text-[#71717A] dark:text-[#A1A1AA]">
                {product.category.toUpperCase()}
              </span>
            </div>
          )}

          {/* Top Overlay: Discount / Status + Wishlist Heart */}
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
            <div>
              {product.isSoldOut ? (
                <span className="pointer-events-auto bg-[#111111]/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-xs">
                  Sold out
                </span>
              ) : sellerMissingPayout ? (
                <span className="pointer-events-auto bg-amber-950/90 text-amber-100 text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-xs">
                  Payout pending
                </span>
              ) : discountPct > 0 ? (
                <span className="pointer-events-auto bg-[#FF6B00] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs tabular-nums">
                  -{discountPct}%
                </span>
              ) : product.isNewArrival ? (
                <span className="pointer-events-auto bg-[#9FE870] text-[#111111] text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                  New
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                toggleWishlist(product.id);
              }}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className="pointer-events-auto w-9 h-9 rounded-full bg-white/95 dark:bg-[#15161C]/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-105 transition-transform active:scale-95"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isWishlisted ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Card Body: Name, Seller + Verified Badge, Price, Star Rating + Review Count */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5 min-w-0 text-left">
        <div className="space-y-1 min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-[#111111] dark:text-white line-clamp-2 leading-snug min-h-[34px] sm:min-h-[40px] group-hover:text-[#FF6B00] transition-colors">
            {product.title}
          </h3>
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                {product.sellerShopName || product.sellerDisplayName}
              </p>
              <VerifiedSellerBadge
                isVerified={isVerified}
                tier={verificationTier}
                size="xs"
              />
            </div>
            {!product.isSoldOut && product.stock > 0 && product.stock <= 3 && (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                {product.stock} left
              </span>
            )}
          </div>
        </div>

        <div className="flex items-end justify-between gap-1.5 pt-1 min-w-0">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-extrabold text-[#111111] dark:text-white tracking-tight tabular-nums leading-tight truncate">
              {formatNaira(product.displayPrice)}
            </div>
            {hasDiscount && product.compareAtPrice && (
              <div className="text-[11px] text-[#A1A1AA] line-through tabular-nums leading-tight truncate mt-0.5">
                {formatNaira(product.compareAtPrice)}
              </div>
            )}
          </div>

          <div className="flex items-center gap-0.5 text-[11px] font-bold text-[#111111] dark:text-white shrink-0 tabular-nums leading-none pb-0.5">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <span>{product.rating.toFixed(1)}</span>
            <span className="text-[#71717A] dark:text-[#A1A1AA] font-normal">
              ({product.reviewCount || 0})
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
