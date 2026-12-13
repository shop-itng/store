import React, { useState, useEffect, useRef } from 'react';
import { Product } from '../types';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import { formatNaira } from '../utils/pricing';
import {
  ArrowLeft,
  Heart,
  Share2,
  Copy,
  Check,
  Star,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  Flag,
  ShoppingBag,
  MessageSquare,
  MessageCircle,
  ImageOff,
  UserPlus,
  UserCheck,
  Clock,
  ChevronLeft,
  ChevronRight,
  Truck,
  Tag,
} from 'lucide-react';
import { ShareButtons } from './ShareButtons';
import { ReportModal, ReportTarget } from './ReportModal';
import { UserIdentityBadge } from './UserIdentityBadge';
import { VerifiedSellerBadge } from './VerifiedSellerBadge';
import { checkLinksAndPhones } from '../utils/antiBypass';

interface ProductDetailViewProps {
  product: Product;
  onBack: () => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({ product, onBack }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const {
    currentUser,
    getSellerById,
    openProfile,
    wishlist,
    toggleWishlist,
    addToCart,
    notify,
    lowDataMode,
    setActiveView,
    openChat,
    subscribeRestockAlert,
    checkRestockAlert,
    followUser,
    unfollowUser,
    openAuthModal,
    paymentsEnabled,
    replyToProductReview,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  const seller = getSellerById(product.sellerId);
  const sellerMissingPayout =
    product.hasPayoutAccount === false || seller?.hasPayoutAccount === false;
  const isWishlisted = wishlist.includes(product.id);
  const isOwnProduct = Boolean(
    currentUser && (currentUser.id === product.sellerId || currentUser.sellerProfile?.id === product.sellerId)
  );

  const canonicalProductUrl =
    (typeof window !== 'undefined' ? window.location.origin : 'https://shopitng.vercel.app') +
    `/?product=${encodeURIComponent(product.id)}`;

  const galleryImages = product.images && product.images.length > 0 ? product.images : [];
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  // Customization selections
  const [selectedColor, setSelectedColor] = useState(
    product.customization?.availableColors?.[0] || ''
  );
  const [selectedSize, setSelectedSize] = useState(
    product.customization?.availableSizes?.[0] || ''
  );
  const [selectedLength, setSelectedLength] = useState(
    product.customization?.availableLengths?.[0] || ''
  );
  const [customNameInput, setCustomNameInput] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [notifyMeSet, setNotifyMeSet] = useState(false);
  const [notifyLoading, setNotifyLoading] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [followStatus, setFollowStatus] = useState<'none' | 'pending' | 'accepted'>('none');
  const [followBusy, setFollowBusy] = useState(false);
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replySubmitting, setReplySubmitting] = useState(false);

  useEffect(() => {
    setSelectedPhotoIndex(0);
    setImageLoaded(false);
    setImageError(false);
    setSelectedColor(product.customization?.availableColors?.[0] || '');
    setSelectedSize(product.customization?.availableSizes?.[0] || '');
    setSelectedLength(product.customization?.availableLengths?.[0] || '');
    setCustomNameInput('');
    setQuantity(1);
  }, [product.id]);

  useEffect(() => {
    let cancelled = false;
    if (!currentUser?.id || isOwnProduct) {
      setFollowStatus('none');
      return;
    }
    const targetSlug = product.sellerProfileSlug || seller?.profileSlug || product.sellerId;
    fetch(`/api/profiles/${encodeURIComponent(targetSlug)}`, {
      credentials: 'include',
    })
      .then(r => r.json())
      .then(data => {
        if (!cancelled && data.status && data.profile?.followStatus) {
          setFollowStatus(data.profile.followStatus);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product.sellerId, product.sellerProfileSlug, seller?.profileSlug, currentUser?.id, isOwnProduct]);

  useEffect(() => {
    let cancelled = false;
    if (product.isSoldOut && currentUser) {
      checkRestockAlert(product.id).then(active => {
        if (!cancelled) setNotifyMeSet(active);
      });
    } else {
      setNotifyMeSet(false);
    }
    return () => {
      cancelled = true;
    };
  }, [product.id, product.isSoldOut, currentUser?.id]);

  const itemTotal = product.sellerPrice * quantity;
  const serviceFeeTotal = product.serviceFee * quantity;
  const grandTotal = itemTotal + serviceFeeTotal;

  const hasDiscount = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.displayPrice
  );
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPrice! - product.displayPrice) / product.compareAtPrice!) * 100)
    : 0;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleShare = async (platform: 'native' | 'whatsapp' | 'copy') => {
    const shareText = `Check out "${product.title}" by ${product.sellerShopName} for ${formatNaira(
      product.displayPrice
    )} on Shop It!`;

    if (platform === 'native' && canNativeShare) {
      try {
        await navigator.share({
          title: `${product.title} · Shop It`,
          text: shareText,
          url: canonicalProductUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    if (platform === 'whatsapp') {
      const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${canonicalProductUrl}`)}`;
      const link = document.createElement('a');
      link.href = whatsappUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify('Opened WhatsApp share', 'info');
    } else {
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(canonicalProductUrl);
        } else {
          const input = document.createElement('input');
          input.value = canonicalProductUrl;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          document.body.removeChild(input);
        }
        setCopiedLink(true);
        notify('Product link copied!', 'success');
        setTimeout(() => setCopiedLink(false), 2000);
      } catch {
        notify('Could not copy link automatically.', 'error');
      }
    }
  };

  const handleAddToCart = () => {
    if (product.isSoldOut) return;
    if (sellerMissingPayout) {
      notify(
        'This item cannot be purchased yet because the seller has not set up their payout account.',
        'error'
      );
      return;
    }
    addToCart({
      id: `cart_${Date.now()}`,
      product,
      quantity,
      selectedColor: selectedColor || undefined,
      selectedSize: selectedSize || undefined,
      selectedLength: selectedLength || undefined,
      customNameText: customNameInput.trim() || undefined,
      deliveryMethod: 'buyer_arranged',
    });
  };

  const handleBuyNow = () => {
    if (product.isSoldOut) return;
    if (sellerMissingPayout) {
      notify(
        'This item cannot be purchased yet because the seller has not set up their payout account.',
        'error'
      );
      return;
    }
    const added = addToCart({
      id: `cart_${Date.now()}`,
      product,
      quantity,
      selectedColor: selectedColor || undefined,
      selectedSize: selectedSize || undefined,
      selectedLength: selectedLength || undefined,
      customNameText: customNameInput.trim() || undefined,
      deliveryMethod: 'buyer_arranged',
    });
    if (added) {
      setActiveView('cart');
    }
  };

  const handleRestockSubscribe = async () => {
    setNotifyLoading(true);
    const res = await subscribeRestockAlert(product.id);
    setNotifyLoading(false);
    if (res.subscribed) {
      setNotifyMeSet(true);
    }
  };

  const handleSellerFollowToggle = async () => {
    if (followBusy) return;
    if (!currentUser) {
      openAuthModal('login');
      return;
    }
    setFollowBusy(true);
    if (followStatus === 'none') {
      const res = await followUser(product.sellerId);
      if (res.status) {
        setFollowStatus(res.followStatus || 'accepted');
      }
    } else {
      const res = await unfollowUser(product.sellerId);
      if (res.status) {
        setFollowStatus('none');
      }
    }
    setFollowBusy(false);
  };

  const goToSlide = (idx: number) => {
    if (galleryImages.length <= 1) return;
    const next = (idx + galleryImages.length) % galleryImages.length;
    setSelectedPhotoIndex(next);
    setImageError(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-0 sm:px-6 sm:py-6 pb-24 md:pb-10 space-y-6 min-w-0">
      {/* Desktop Top Bar */}
      <div className="hidden sm:flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="flex items-center gap-2">
          {canNativeShare && (
            <button
              type="button"
              onClick={() => handleShare('native')}
              className="px-3.5 py-2 text-xs font-bold text-[#9FE870] bg-[#111111] hover:bg-[#27272A] rounded-full transition-colors flex items-center gap-1.5 min-h-[40px]"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleShare('whatsapp')}
            className="px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-full transition-colors flex items-center gap-1.5 min-h-[40px]"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => handleShare('copy')}
            title="Copy product link"
            className="w-10 h-10 text-[#52525B] dark:text-neutral-300 rounded-full border border-neutral-200 dark:border-[#27272A] hover:bg-neutral-50 dark:hover:bg-[#1E2028] flex items-center justify-center"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Wishlist"
            className="w-10 h-10 rounded-full border border-neutral-200 dark:border-[#27272A] hover:bg-neutral-50 dark:hover:bg-[#1E2028] flex items-center justify-center"
          >
            <Heart
              className={`w-4 h-4 ${
                isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-[#52525B] dark:text-neutral-300'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Main PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 sm:gap-6 lg:gap-10 items-start">
        {/* Left Column: Swipeable Image Gallery */}
        <div className="lg:col-span-7 space-y-3 min-w-0">
          <div
            onTouchStart={e => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={e => {
              if (touchStartXRef.current === null || galleryImages.length <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
              const diff = touchStartXRef.current - endX;
              if (Math.abs(diff) > 40) {
                goToSlide(diff > 0 ? selectedPhotoIndex + 1 : selectedPhotoIndex - 1);
              }
              touchStartXRef.current = null;
            }}
            className="relative aspect-square sm:aspect-[4/3] w-full bg-neutral-100 dark:bg-[#1E2028] sm:rounded-3xl overflow-hidden shadow-xs"
          >
            {/* Floating Back & Wishlist Over Image (Mobile & Desktop quick access) */}
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="sm:hidden absolute top-3 left-3 z-20 w-10 h-10 rounded-full bg-white/90 dark:bg-[#15161C]/90 backdrop-blur-md text-[#111111] dark:text-white shadow-md flex items-center justify-center active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="sm:hidden absolute top-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleShare(canNativeShare ? 'native' : 'copy')}
                aria-label="Share product"
                className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#15161C]/90 backdrop-blur-md text-[#111111] dark:text-white shadow-md flex items-center justify-center active:scale-95 transition-transform"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className="w-10 h-10 rounded-full bg-white/90 dark:bg-[#15161C]/90 backdrop-blur-md shadow-md flex items-center justify-center active:scale-95 transition-transform"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-[#111111] dark:text-white'
                  }`}
                />
              </button>
            </div>

            {!lowDataMode && !imageLoaded && (
              <div className="absolute inset-0 skeleton-shimmer z-0" />
            )}

            {lowDataMode ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-neutral-100 dark:bg-[#1E2028] text-center">
                <span className="text-base font-bold text-[#111111] dark:text-white">{product.title}</span>
                <span className="text-xs text-amber-700 dark:text-amber-300 mt-2 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-full">
                  Low-Data Mode active
                </span>
              </div>
            ) : !imageError && galleryImages[selectedPhotoIndex] ? (
              <div
                className="w-full h-full flex transition-transform duration-300 ease-out"
                style={{ transform: `translateX(-${selectedPhotoIndex * 100}%)` }}
              >
                {galleryImages.map((imgUrl, idx) => (
                  <img
                    key={idx}
                    src={imgUrl}
                    alt={`${product.title} ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => {
                      if (idx === selectedPhotoIndex) setImageError(true);
                    }}
                    className="w-full h-full object-cover object-center shrink-0"
                  />
                ))}
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-neutral-100 dark:bg-[#1E2028] text-neutral-400">
                <ImageOff className="w-10 h-10 mb-2 stroke-1" />
                <span className="text-xs font-semibold">{product.title}</span>
              </div>
            )}

            {/* Prev/Next controls when > 1 photo */}
            {galleryImages.length > 1 && !lowDataMode && (
              <>
                <button
                  type="button"
                  onClick={() => goToSlide(selectedPhotoIndex - 1)}
                  aria-label="Previous photo"
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/85 dark:bg-[#15161C]/85 text-[#111111] dark:text-white shadow-md items-center justify-center hover:bg-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToSlide(selectedPhotoIndex + 1)}
                  aria-label="Next photo"
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/85 dark:bg-[#15161C]/85 text-[#111111] dark:text-white shadow-md items-center justify-center hover:bg-white transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Gallery Dots */}
                <div className="absolute bottom-8 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-sm">
                  {galleryImages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Photo ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        selectedPhotoIndex === idx ? 'w-5 bg-white' : 'w-2 bg-white/55'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}

            {product.isSoldOut && (
              <div className="absolute inset-0 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center z-10">
                <span className="px-4 py-2 bg-white text-[#111111] font-bold rounded-full text-sm shadow-md">
                  Temporarily Sold Out
                </span>
              </div>
            )}
          </div>

          {/* Thumbnail switcher */}
          {galleryImages.length > 1 && !lowDataMode && (
            <div className="hidden sm:flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`w-16 h-16 rounded-2xl overflow-hidden border-2 transition-all shrink-0 ${
                    selectedPhotoIndex === idx
                      ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/20'
                      : 'border-neutral-200 dark:border-[#27272A] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.title} thumb ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Desktop Description Card */}
          <div className="hidden lg:block bg-white dark:bg-[#15161C] rounded-3xl p-6 border border-neutral-200/70 dark:border-[#27272A] space-y-3 shadow-[0_12px_28px_-20px_rgba(17,17,17,0.18)]">
            <h2 className="text-base font-extrabold text-[#111111] dark:text-white">
              About this item
            </h2>
            <p className="text-sm text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
            <div className="bg-[#FAFAFA] dark:bg-[#1E2028] rounded-2xl p-4 space-y-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <div className="flex items-center gap-2 font-bold text-[#111111] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-[#9FE870]" />
                <span>{trustCopy.productInfoTitle}</span>
              </div>
              <p>{trustCopy.productInfoBody}</p>
            </div>
          </div>
        </div>

        {/* Right Column: Slide-Up Purchase Sheet */}
        <div className="lg:col-span-5 -mt-5 sm:mt-0 relative z-10 animate-sheet-up bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 space-y-5 border border-neutral-200/70 dark:border-[#27272A] shadow-[0_-12px_30px_-15px_rgba(17,17,17,0.16)] sm:shadow-[0_14px_34px_-18px_rgba(17,17,17,0.14)] min-w-0">
          {/* Drag indicator pill on mobile */}
          <div className="sm:hidden w-10 h-1 bg-neutral-200 dark:bg-neutral-700 rounded-full mx-auto -mt-1 mb-1" />

          {/* Title, Rating & Price */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#111111] dark:text-white leading-snug">
                {product.title}
              </h1>
              {hasDiscount && (
                <span className="px-2.5 py-1 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold shrink-0">
                  -{discountPercent}%
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <div className="inline-flex items-center gap-1 font-bold text-[#111111] dark:text-white bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 rounded-full">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span className="tabular-nums">{product.rating.toFixed(1)}</span>
                <span className="text-[#71717A] dark:text-[#A1A1AA] font-normal">
                  ({product.reviewCount})
                </span>
              </div>
              <span aria-hidden="true">·</span>
              <span className={product.stock > 0 ? 'text-emerald-700 dark:text-[#9FE870] font-semibold' : 'text-neutral-400'}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            <div className="pt-1 flex flex-wrap items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#111111] dark:text-white tabular-nums tracking-tight">
                {formatNaira(product.displayPrice)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#71717A] line-through tabular-nums">
                  {formatNaira(product.compareAtPrice!)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
              Item {formatNaira(product.sellerPrice)} + {trustCopy.productFeeLabel} {formatNaira(product.serviceFee)}
            </p>
          </div>

          {/* Clickable Seller Shop Strip */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => openProfile(product.sellerProfileSlug || seller?.profileSlug || product.sellerId)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openProfile(product.sellerProfileSlug || seller?.profileSlug || product.sellerId);
                }
              }}
              className="text-left min-w-0 flex-1 group cursor-pointer"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <UserIdentityBadge
                  userId={product.sellerId}
                  profileSlug={product.sellerProfileSlug || seller?.profileSlug}
                  displayName={product.sellerShopName || product.sellerDisplayName}
                  avatarUrl={product.sellerAvatarUrl || seller?.logoUrl}
                  stopPropagation={false}
                  isVerified={false}
                  size="sm"
                />
                <VerifiedSellerBadge
                  isVerified={Boolean(
                    (seller?.isVerifiedSeller &&
                      (seller?.verificationStatus === 'verified' || seller?.verificationStatus === 'approved')) ||
                      seller?.isVerifiedSeller ||
                      product.sellerBadges?.includes('verified') ||
                      (product.sellerVerificationTier && product.sellerVerificationTier !== 'none')
                  )}
                  tier={product.sellerVerificationTier || seller?.verificationTier}
                  size="xs"
                />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1">
                <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
                <span className="truncate">{product.locationArea || 'Nigeria'}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#FF6B00] font-bold group-hover:underline shrink-0">
                  Visit shop
                </span>
              </div>
            </div>

            {!isOwnProduct && (
              <button
                type="button"
                disabled={followBusy}
                onClick={() => void handleSellerFollowToggle()}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors ${
                  followStatus === 'accepted'
                    ? 'bg-[#9FE870] text-[#111111]'
                    : followStatus === 'pending'
                    ? 'bg-[#FFF4EC] text-[#C2410C]'
                    : 'bg-white dark:bg-[#15161C] text-[#111111] dark:text-white border border-neutral-200 dark:border-[#27272A]'
                }`}
              >
                {followStatus === 'accepted' ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Following</span>
                  </>
                ) : followStatus === 'pending' ? (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    <span>Requested</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Follow</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Variation Options: Size, Colour, Length, Custom Name */}
          {product.customization && (
            <div className="space-y-4">
              {product.customization.availableSizes && product.customization.availableSizes.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#111111] dark:text-white block">
                    Size: <span className="text-[#FF6B00]">{selectedSize}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.customization.availableSizes.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                          selectedSize === s
                            ? 'bg-[#111111] text-[#9FE870] dark:bg-[#FF6B00] dark:text-white shadow-xs'
                            : 'bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-neutral-200 dark:hover:bg-[#27272A]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.customization.availableColors && product.customization.availableColors.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#111111] dark:text-white block">
                    Colour: <span className="text-[#FF6B00]">{selectedColor}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.customization.availableColors.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                          selectedColor === c
                            ? 'bg-[#111111] text-[#9FE870] dark:bg-[#FF6B00] dark:text-white shadow-xs'
                            : 'bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-neutral-200 dark:hover:bg-[#27272A]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.customization.availableLengths && product.customization.availableLengths.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#111111] dark:text-white block">
                    Length: <span className="text-[#FF6B00]">{selectedLength}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {product.customization.availableLengths.map(len => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => setSelectedLength(len)}
                        className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                          selectedLength === len
                            ? 'bg-[#111111] text-[#9FE870] dark:bg-[#FF6B00] dark:text-white shadow-xs'
                            : 'bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8] hover:bg-neutral-200 dark:hover:bg-[#27272A]'
                        }`}
                      >
                        {len}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.customization.allowsCustomName && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#111111] dark:text-white block">
                    Custom Name or Note
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={customNameInput}
                    onChange={e => setCustomNameInput(e.target.value)}
                    placeholder="e.g. CHIDINMA or T&K"
                    className="w-full h-11 px-4 rounded-2xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs sm:text-sm text-[#111111] dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                  <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] block">
                    {product.customization.notesPrompt || 'Personalised to your order'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Buyer-Arranged Delivery Note (No delivery fee picker) */}
          <div className="p-3.5 rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] flex items-center gap-3 text-xs">
            <div className="w-9 h-9 rounded-full bg-[#9FE870]/30 text-[#111111] dark:text-[#9FE870] flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#111111] dark:text-white">
                Delivery arranged by buyer
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                No extra platform delivery fee — agree on meetup or dispatch directly with the seller.
              </p>
            </div>
          </div>

          {/* Quantity Selector */}
          {!product.isSoldOut && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[#111111] dark:text-white">Quantity</span>
                <div className="flex items-center rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] p-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-9 h-9 rounded-full bg-white dark:bg-[#15161C] flex items-center justify-center text-[#111111] dark:text-white font-bold shadow-2xs"
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-xs font-bold tabular-nums text-[#111111] dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity(Math.min(Math.max(1, product.stock), quantity + 1))}
                    className="w-9 h-9 rounded-full bg-white dark:bg-[#15161C] flex items-center justify-center text-[#111111] dark:text-white font-bold shadow-2xs"
                  >
                    +
                  </button>
                </div>
              </div>
              <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Total:{' '}
                <strong className="text-[#111111] dark:text-white tabular-nums font-extrabold">
                  {formatNaira(grandTotal)}
                </strong>
              </span>
            </div>
          )}

          {/* Mobile Description inside Sheet */}
          <div className="lg:hidden pt-3 border-t border-neutral-100 dark:border-[#27272A] space-y-2.5">
            <h2 className="text-sm font-extrabold text-[#111111] dark:text-white">
              About this item
            </h2>
            <p className="text-xs sm:text-sm text-[#52525B] dark:text-[#D4D4D8] leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
            <div className="bg-[#FAFAFA] dark:bg-[#1E2028] rounded-2xl p-3.5 space-y-1 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              <div className="flex items-center gap-1.5 font-bold text-[#111111] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-[#9FE870]" />
                <span>{trustCopy.productInfoTitle}</span>
              </div>
              <p>{trustCopy.productInfoBody}</p>
            </div>
          </div>

          {/* Sticky Add to Bag & Buy Now Bar */}
          {!product.isSoldOut ? (
            sellerMissingPayout ? (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 space-y-2 text-xs text-amber-950 dark:text-amber-100">
                <p className="font-bold">Unavailable for purchase right now</p>
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  This seller has not connected their payout bank account yet. Checkout unlocks automatically once they save their payout account.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled
                    className="h-11 rounded-full bg-neutral-200 dark:bg-[#1E2028] text-neutral-500 font-bold text-xs cursor-not-allowed"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    disabled
                    className="h-11 rounded-full bg-neutral-200 dark:bg-[#1E2028] text-neutral-500 font-bold text-xs cursor-not-allowed"
                  >
                    Payout Pending
                  </button>
                </div>
              </div>
            ) : (
              <div className="fixed bottom-0 left-0 right-0 md:static z-30 bg-white/95 dark:bg-[#15161C]/95 backdrop-blur-xl md:bg-transparent md:backdrop-blur-none border-t border-neutral-200/80 dark:border-[#27272A] md:border-t-0 px-4 py-3 md:p-0">
                <div className="max-w-7xl mx-auto grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="h-12 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] hover:bg-neutral-200 dark:hover:bg-[#27272A] text-[#111111] dark:text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#FF6B00]" />
                    <span>Add to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="h-12 btn-brand-primary text-xs sm:text-sm flex items-center justify-center gap-1.5 px-3"
                  >
                    <span className="truncate">
                      {paymentsEnabled ? `Buy Now · ${formatNaira(grandTotal)}` : 'Buy Now'}
                    </span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleRestockSubscribe}
                disabled={notifyMeSet || notifyLoading}
                className={`w-full h-12 rounded-full font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all ${
                  notifyMeSet
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'btn-brand-dark'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {notifyLoading
                    ? 'Saving Restock Alert...'
                    : notifyMeSet
                    ? 'Restock Alert Active'
                    : 'Notify Me When Restocked'}
                </span>
              </button>
              <p className="text-[11px] text-[#71717A] text-center">
                We will notify you as soon as the seller adds stock.
              </p>
            </div>
          )}

          {/* Ask Seller / Make an Offer / Manage Listing */}
          {!isOwnProduct ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void openChat(undefined, { productId: product.id, sellerId: product.sellerId })}
                className="w-full h-11 btn-brand-dark text-xs flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4 text-[#9FE870]" />
                <span>{trustCopy.productChatButtonLabel}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void openChat(undefined, {
                    productId: product.id,
                    sellerId: product.sellerId,
                    openOfferComposer: true,
                  })
                }
                className="w-full h-11 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] border border-[#FED7AA] dark:border-[#FF6B00]/50 hover:border-[#FF6B00] text-[#FF6B00] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Tag className="w-4 h-4" />
                <span>Make an Offer</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveView('seller_dashboard')}
              className="w-full h-11 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] text-[#111111] dark:text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <span>Manage in Seller Dashboard</span>
            </button>
          )}

          {/* Share Strip */}
          <div className="pt-3 border-t border-neutral-100 dark:border-[#27272A] space-y-2">
            <ShareButtons
              title={product.title}
              price={product.displayPrice}
              sellerShopName={product.sellerShopName}
              campus={product.sellerCampus}
              imageUrl={product.images[0]}
              url={canonicalProductUrl}
            />
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA]">
            <button
              type="button"
              onClick={() =>
                setReportTarget({
                  targetType: 'product',
                  targetId: product.id,
                  targetTitle: product.title,
                })
              }
              className="flex items-center gap-1 hover:text-rose-600 transition-colors"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report this item</span>
            </button>
            <span>Protected Chat</span>
          </div>
        </div>
      </div>

      {/* Verified Reviews Section */}
      {(() => {
        const sortedReviews = [...(product.reviews || [])].sort((a, b) => {
          const tb = Date.parse(b.date || '') || 0;
          const ta = Date.parse(a.date || '') || 0;
          return tb - ta;
        });

        const handleReplySubmit = async (reviewId: string) => {
          const check = checkLinksAndPhones(replyDraft);
          if (check.blocked) {
            setReplyError(check.reason || 'Links and phone numbers are not allowed in replies.');
            return;
          }
          if (!replyDraft.trim()) {
            setReplyError('Please enter a short reply.');
            return;
          }
          setReplySubmitting(true);
          setReplyError(null);
          const res = await replyToProductReview(product.id, reviewId, replyDraft.trim());
          setReplySubmitting(false);
          if (res.status) {
            setReplyingReviewId(null);
            setReplyDraft('');
          } else if (res.message) {
            setReplyError(res.message);
          }
        };

        return (
          <section className="px-4 sm:px-0 pt-6 border-t border-neutral-200/80 dark:border-[#27272A] space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-white">
                  Buyer Reviews ({product.reviewCount || sortedReviews.length})
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                  Verified purchases only. Buyer contact details are always kept private.
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 rounded-full">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span className="text-base font-extrabold tabular-nums text-[#111111] dark:text-white">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  ({product.reviewCount || sortedReviews.length})
                </span>
              </div>
            </div>

            {sortedReviews.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {sortedReviews.map(rev => {
                  const firstToken = (rev.reviewerName || '').trim().split(/\s+/)[0] || '';
                  const safeDisplayName =
                    firstToken && !firstToken.includes('@') && !/\d{4,}/.test(firstToken)
                      ? firstToken
                      : 'Verified buyer';

                  return (
                    <div
                      key={rev.id}
                      className="p-4 bg-white dark:bg-[#15161C] rounded-2xl border border-neutral-200/70 dark:border-[#27272A] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] text-[#FF6B00] border border-[#FED7AA] dark:border-[#27272A] flex items-center justify-center text-xs font-black shrink-0">
                            {safeDisplayName[0]?.toUpperCase() || 'V'}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#111111] dark:text-white block truncate">
                              {safeDisplayName}
                            </span>
                            <span className="text-[10px] text-emerald-700 dark:text-[#9FE870] font-semibold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Verified buyer</span>
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[#71717A]">{rev.date}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                targetType: 'review',
                                targetId: rev.id,
                                targetTitle: `Review by ${safeDisplayName} on ${product.title}`,
                              })
                            }
                            title="Report Review"
                            className="text-neutral-400 hover:text-rose-600 transition-colors p-1"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 text-amber-500 text-xs">
                        {[1, 2, 3, 4, 5].map(n => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= rev.rating
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-neutral-300 dark:text-neutral-700'
                            }`}
                          />
                        ))}
                      </div>

                      <p className="text-xs text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
                        {rev.comment}
                      </p>

                      {rev.sellerReply && (
                        <div className="mt-2 p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200/70 dark:border-[#27272A] space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#111111] dark:text-white">
                              Seller Reply · {product.sellerShopName}
                            </span>
                            {rev.sellerRepliedAt && (
                              <span className="text-[#71717A] dark:text-[#A1A1AA]">
                                {String(rev.sellerRepliedAt).split('T')[0]}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
                            {rev.sellerReply}
                          </p>
                        </div>
                      )}

                      {isOwnProduct && !rev.sellerReply && (
                        <div className="pt-1">
                          {replyingReviewId === rev.id ? (
                            <div className="space-y-2 p-3 rounded-xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200 dark:border-[#27272A]">
                              <textarea
                                rows={2}
                                maxLength={400}
                                value={replyDraft}
                                onChange={e => {
                                  const next = e.target.value;
                                  setReplyDraft(next);
                                  const check = checkLinksAndPhones(next);
                                  setReplyError(
                                    check.blocked
                                      ? check.reason || 'Links and phone numbers are not allowed.'
                                      : null
                                  );
                                }}
                                placeholder="Write a polite reply (you can reply once; no links or phone numbers)..."
                                className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#15161C] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
                              />
                              {replyError && (
                                <p className="text-[11px] text-rose-600 font-semibold">{replyError}</p>
                              )}
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyingReviewId(null);
                                    setReplyDraft('');
                                    setReplyError(null);
                                  }}
                                  className="px-3 py-1 text-xs font-semibold text-[#71717A]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={replySubmitting || Boolean(replyError)}
                                  onClick={() => void handleReplySubmit(rev.id)}
                                  className="px-3.5 py-1.5 rounded-full bg-[#111111] text-[#9FE870] text-xs font-bold disabled:opacity-50"
                                >
                                  {replySubmitting ? 'Posting...' : 'Post Reply'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingReviewId(rev.id);
                                setReplyDraft('');
                                setReplyError(null);
                              }}
                              className="text-[11px] font-bold text-[#FF6B00] hover:underline"
                            >
                              Reply to review (once)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#15161C] border border-neutral-200/70 dark:border-[#27272A] text-center text-xs text-[#71717A] dark:text-[#A1A1AA]">
                No reviews yet. Buyers can rate and review this item after delivery.
              </div>
            )}
          </section>
        );
      })()}

      <ReportModal
        target={reportTarget}
        isOpen={!!reportTarget}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
};
