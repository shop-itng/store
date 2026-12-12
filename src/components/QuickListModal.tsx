import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { LocationPicker } from './LocationPicker';
import { ProductCategory } from '../types';
import { getPricingBreakdown, formatNaira } from '../utils/pricing';
import { clientContainsForbiddenContactInfo } from '../utils/profileConstants';
import { uploadFileToServer } from '../utils/fileUpload';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import {
  X,
  Upload,
  Camera,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  AlertCircle,
  Save,
  AlertTriangle,
} from 'lucide-react';

export const QuickListModal: React.FC = () => {
  const {
    isQuickListModalOpen,
    editingProduct,
    closeQuickListModal,
    openVerificationModal,
    addProduct,
    updateProduct,
    currentSeller,
    currentUser,
    sellers,
    refreshCurrentUser,
    setActiveView,
    openProfile,
    userLocation,
    notify,
    verificationRequests,
    paymentsEnabled,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  useEffect(() => {
    if (isQuickListModalOpen) {
      refreshCurrentUser();
    }
  }, [isQuickListModalOpen, refreshCurrentUser]);

  const isSellerVerified = Boolean(
    (currentSeller?.isVerifiedSeller &&
      (currentSeller.verificationStatus === 'verified' || currentSeller.verificationStatus === 'approved')) ||
    currentSeller?.isVerifiedSeller ||
    currentSeller?.verificationStatus === 'verified' ||
    currentSeller?.verificationStatus === 'approved' ||
    currentSeller?.badges?.includes('verified') ||
    currentUser?.sellerProfile?.isVerifiedSeller ||
    currentUser?.sellerProfile?.verificationStatus === 'verified' ||
    currentUser?.sellerProfile?.verificationStatus === 'approved' ||
    (currentUser as any)?.isVerifiedSeller ||
    (currentUser as any)?.verificationStatus === 'verified' ||
    (currentUser as any)?.verificationStatus === 'approved' ||
    verificationRequests?.some(r =>
      (r.sellerId === currentSeller?.id || r.sellerId === currentUser?.id || r.sellerId === currentUser?.sellerProfile?.id) &&
      (r.status === 'verified' || r.status === 'approved')
    ) ||
    currentUser?.role === 'admin'
  );

  const rawVerifStatus =
    currentSeller?.verificationStatus ||
    currentUser?.sellerProfile?.verificationStatus ||
    (currentUser as any)?.verificationStatus ||
    'not_started';
  const verifRejectionReason =
    currentSeller?.verificationRejectionReason ||
    currentUser?.sellerProfile?.verificationRejectionReason;
  const isPendingVerif =
    !isSellerVerified &&
    (rawVerifStatus === 'pending' || (rawVerifStatus as string) === 'pending_approval');
  const isRejectedVerif =
    !isSellerVerified &&
    (rawVerifStatus === 'rejected' || rawVerifStatus === 'needs_resubmission');

  const isSellerSuspended = Boolean(
    currentSeller?.isSuspended || currentUser?.sellerProfile?.isSuspended
  );
  const sellerSuspensionReason =
    currentSeller?.suspensionReason || currentUser?.sellerProfile?.suspensionReason;

  // Location selector (University or State > City > Custom Area)
  const [stateName, setStateName] = useState(userLocation.state || 'Lagos');
  const [cityName, setCityName] = useState(userLocation.city || '');
  const [campusName, setCampusName] = useState(currentSeller?.campus ?? '');
  const [areaName, setAreaName] = useState(currentSeller?.locationArea || userLocation.area || '');

  // Craft state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('beads');
  const [sellerPrice, setSellerPrice] = useState<number>(3500);
  const [compareAtPrice, setCompareAtPrice] = useState<string>('');
  const [stock, setStock] = useState<number>(5);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [availableColors, setAvailableColors] = useState('');
  const [availableSizes, setAvailableSizes] = useState('');
  const [availableLengths, setAvailableLengths] = useState('');
  const [allowsCustomName, setAllowsCustomName] = useState(false);
  const [pickupFee, setPickupFee] = useState<number>(0);
  const [localDeliveryFee, setLocalDeliveryFee] = useState<number>(0);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isQuickListModalOpen) return;
    if (editingProduct) {
      setTitle(editingProduct.title || '');
      setCategory(editingProduct.category || 'beads');
      setSellerPrice(editingProduct.sellerPrice || 3500);
      setCompareAtPrice(
        editingProduct.compareAtPrice && editingProduct.compareAtPrice > editingProduct.displayPrice
          ? String(editingProduct.compareAtPrice)
          : ''
      );
      setStock(typeof editingProduct.stock === 'number' ? editingProduct.stock : 1);
      setDescription(editingProduct.description || '');
      setImageUrl(editingProduct.images?.[0] || '');
      setAvailableColors(editingProduct.customization?.availableColors?.join(', ') || '');
      setAvailableSizes(editingProduct.customization?.availableSizes?.join(', ') || '');
      setAvailableLengths(editingProduct.customization?.availableLengths?.join(', ') || '');
      setAllowsCustomName(Boolean(editingProduct.customization?.allowsCustomName));
      setPickupFee(editingProduct.delivery?.pickupFee ?? 0);
      setLocalDeliveryFee(editingProduct.delivery?.localDeliveryFee ?? 0);
      setStateName(editingProduct.location?.state || currentSeller?.location?.state || userLocation.state || 'Lagos');
      setCityName(editingProduct.location?.city || currentSeller?.location?.city || userLocation.city || '');
      setCampusName(editingProduct.sellerCampus ?? currentSeller?.campus ?? '');
      setAreaName(
        editingProduct.location?.area ||
          editingProduct.locationArea ||
          currentSeller?.locationArea ||
          userLocation.area ||
          ''
      );
    } else {
      setTitle('');
      setCategory('beads');
      setSellerPrice(3500);
      setCompareAtPrice('');
      setStock(5);
      setDescription('');
      setImageUrl('');
      setAvailableColors('');
      setAvailableSizes('');
      setAvailableLengths('');
      setAllowsCustomName(false);
      setPickupFee(0);
      setLocalDeliveryFee(0);
      setStateName(currentSeller?.location?.state || currentUser?.locationState || userLocation.state || 'Lagos');
      setCityName(currentSeller?.location?.city || userLocation.city || '');
      setCampusName(currentSeller?.campus ?? currentUser?.campus ?? '');
      setAreaName(currentSeller?.locationArea || currentUser?.locationArea || userLocation.area || '');
    }
  }, [isQuickListModalOpen, editingProduct, userLocation, currentSeller, currentUser]);

  if (!isQuickListModalOpen) return null;

  const pricing = getPricingBreakdown(sellerPrice);

  const titleCheck = title.trim() ? clientContainsForbiddenContactInfo(title) : { blocked: false };
  const descCheck = description.trim() ? clientContainsForbiddenContactInfo(description) : { blocked: false };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select an image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    setIsCompressing(true);
    try {
      const uploaded = await uploadFileToServer(file, 'product');
      setImageUrl(uploaded.url);
      notify('Your product photo has been uploaded cleanly!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload image. Please try again.', 'error');
    } finally {
      setIsCompressing(false);
    }
  };

  const submitListing = async (saveAsDraft: boolean) => {
    if (isSellerSuspended) {
      notify(
        sellerSuspensionReason
          ? `Your seller account is suspended (${sellerSuspensionReason}). You cannot list or sell products.`
          : 'Your seller account is suspended. You cannot list or sell products.',
        'error'
      );
      return;
    }
    if (!isSellerVerified && currentUser?.role !== 'admin') {
      if (isPendingVerif) {
        notify('Your NIN verification is Pending review. You can list products once approved.', 'info');
      } else {
        notify('Complete NIN identity verification before listing products on Shop It.', 'error');
        closeQuickListModal();
        openVerificationModal();
      }
      return;
    }
    if (titleCheck.blocked) {
      notify(titleCheck.reason || 'Title contains forbidden contact details.', 'error');
      return;
    }
    if (descCheck.blocked) {
      notify(descCheck.reason || 'Description contains forbidden contact details.', 'error');
      return;
    }

    if (!imageUrl) {
      notify('Please upload a real picture of your product. Preset/stock images are not allowed.', 'error');
      return;
    }

    if (!title.trim()) {
      notify('Please enter a title for your product.', 'error');
      return;
    }

    if (sellerPrice < 100) {
      notify('Minimum price is ₦100.', 'error');
      return;
    }

    const parsedCompareAt = Number(compareAtPrice);
    const validCompareAt =
      Number.isFinite(parsedCompareAt) && parsedCompareAt > pricing.displayPrice
        ? parsedCompareAt
        : undefined;

    const parseCsv = (raw: string) =>
      raw
        .split(',')
        .map(v => v.trim())
        .filter(Boolean);
    const colorsArray = parseCsv(availableColors);
    const sizesArray = parseCsv(availableSizes);
    const lengthsArray = parseCsv(availableLengths);
    const customizationPayload =
      allowsCustomName || colorsArray.length > 0 || sizesArray.length > 0 || lengthsArray.length > 0
        ? {
            allowsCustomName,
            availableColors: colorsArray.length > 0 ? colorsArray : undefined,
            availableSizes: sizesArray.length > 0 ? sizesArray : undefined,
            availableLengths: lengthsArray.length > 0 ? lengthsArray : undefined,
          }
        : undefined;

    const cleanCampus = campusName.trim();
    const cleanArea = areaName.trim() || cleanCampus;
    const displayArea = cleanArea || stateName || 'Nigeria';
    if (!cleanCampus && !cleanArea) {
      notify('Please pick a university or enter a town / area for this product.', 'error');
      return;
    }

    const seller = currentSeller || sellers[0];
    const sId = seller?.id || currentUser?.id || `seller_${Date.now()}`;
    const sName = seller?.shopName || currentUser?.displayName || currentUser?.name || 'Independent Maker';

    setIsSubmitting(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          title: title.trim(),
          description: description.trim() || `${title.trim()} crafted with care in ${displayArea}.`,
          category,
          sellerPrice,
          compareAtPrice: validCompareAt,
          stock,
          images: [imageUrl, ...(editingProduct.images?.slice(1) || [])],
          sellerCampus: cleanCampus,
          location: { state: stateName || 'Nigeria', city: cityName || displayArea, area: displayArea },
          locationArea: displayArea,
          isDraft: saveAsDraft,
          isSoldOut: stock <= 0,
          customization: customizationPayload,
          delivery: {
            allowsPickup: true,
            pickupLocation: `${displayArea} Area Pickup`,
            pickupFee,
            allowsLocalDelivery: true,
            localDeliveryFee,
            minOrderForDelivery: 1000,
          },
        });
        notify(
          saveAsDraft ? `Saved "${title.trim()}" to Drafts.` : `Updated "${title.trim()}"!`,
          'success'
        );
      } else {
        await addProduct({
          sellerId: sId,
          sellerShopName: sName,
          sellerCampus: cleanCampus,
          location: {
            state: stateName || 'Nigeria',
            city: cityName || displayArea,
            area: displayArea,
          },
          locationArea: displayArea,
          sellerBadges: isSellerVerified ? ['verified'] : [],
          title: title.trim(),
          description: description.trim() || `${title.trim()} crafted with care in ${displayArea}.`,
          category,
          sellerPrice,
          compareAtPrice: validCompareAt,
          images: [imageUrl],
          stock,
          isDraft: saveAsDraft,
          customization: customizationPayload,
          delivery: {
            allowsPickup: true,
            pickupLocation: `${displayArea} Area Pickup`,
            pickupFee,
            allowsLocalDelivery: true,
            localDeliveryFee,
            minOrderForDelivery: 1000,
          },
        });
        notify(
          saveAsDraft ? `"${title.trim()}" saved to Drafts on your profile.` : `Your craft "${title.trim()}" was published in ${displayArea}!`,
          'success'
        );
      }
      closeQuickListModal();
      if (saveAsDraft && currentUser) {
        openProfile(currentUser.profileSlug || currentUser.id);
      } else if (!editingProduct) {
        setActiveView('catalog');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitListing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs overflow-y-auto animate-backdrop">
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col border border-[#E4E4E7]/80 dark:border-[#27272A] shadow-2xl overflow-hidden sm:my-auto animate-modal-enter">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20" />
        </div>
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E4E7]/80 dark:border-[#27272A] flex items-center justify-between gap-3 bg-white dark:bg-[#15161C]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/shopit-logo.png"
              alt="Shop It"
              className="w-10 h-10 rounded-2xl object-contain shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-base font-black text-[#111111] dark:text-white truncate">
                {editingProduct ? 'Edit Product Listing' : 'List Your Product'}
              </h3>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] font-medium truncate">
                Upload your real product photo and set your price
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeQuickListModal}
            className="text-[#71717A] hover:text-[#111111] dark:hover:text-white w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F4F4F5] dark:hover:bg-[#1E2028] transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Suspension Alert or Verification Status */}
        {isSellerSuspended ? (
          <div className="mx-4 mt-3 p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <span className="font-bold block">Seller Account Suspended</span>
              <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                {sellerSuspensionReason
                  ? `Reason: ${sellerSuspensionReason}. Suspended sellers cannot create or update product listings.`
                  : 'Your seller account is currently suspended and cannot create or update product listings.'}
              </p>
            </div>
          </div>
        ) : isSellerVerified ? (
          <div className="mx-4 mt-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-bold">Verified Maker Store &bull; Verified Badge Active</span>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-200/80 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded-md">
              NIMC Verified
            </span>
          </div>
        ) : (
          <div className="mx-4 mt-3 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
            <AlertCircle className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-black">NIN Verification Required to List Products</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                    isPendingVerif
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : isRejectedVerif
                      ? 'bg-red-100 text-red-900 border-red-300'
                      : 'bg-stone-100 text-stone-700 border-stone-300'
                  }`}
                >
                  {isPendingVerif ? 'Pending' : isRejectedVerif ? 'Rejected' : 'Not submitted'}
                </span>
              </div>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-1">
                {isPendingVerif
                  ? 'Your NIN and live selfie are currently under review. Product listing unlocks as soon as your NIN is verified.'
                  : isRejectedVerif
                  ? `Your previous verification was rejected${verifRejectionReason ? `: ${verifRejectionReason}` : ''}. Please resubmit your NIN documents to list products.`
                  : 'Sellers must complete 11-digit NIN verification and a live selfie check before listing products on Shop It.'}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {!isPendingVerif && (
                  <button
                    type="button"
                    onClick={() => {
                      closeQuickListModal();
                      openVerificationModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] text-white text-[11px] font-bold rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#9FE870]" />
                    <span>{isRejectedVerif ? 'Resubmit NIN Verification' : 'Verify NIN Now'} &rarr;</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await refreshCurrentUser();
                    notify('Refreshed NIN verification status.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <span>Refresh Status</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Location Selector (University or Town / Area) */}
        <div className="px-4 py-3 bg-[#FAFAFA] dark:bg-[#1E2028] border-b border-[#E4E4E7] dark:border-[#27272A]">
          <LocationPicker
            compact
            value={{
              state: stateName,
              city: cityName,
              campus: campusName,
              area: areaName,
            }}
            onChange={loc => {
              setStateName(loc.state);
              setCityName(loc.city);
              setCampusName(loc.campus);
              setAreaName(loc.area);
            }}
            label="Product Location (University or Town / Area)"
            areaPlaceholder="e.g. Enter your town, area or neighborhood"
          />
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {/* Real Photo Upload Requirement Notice */}
          <div className="p-3 bg-[#FFF4EC] dark:bg-[#1E2028] border border-[#FED7AA] dark:border-[#27272A] rounded-xl flex items-start gap-2 text-[#C2410C] dark:text-[#FDBA74]">
            <Camera className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong>Real Product Photo Required: </strong>
              Per Shop It policy, sellers must upload pictures of the actual product they crafted or own. No stock photos or preset templates.
            </div>
          </div>

          {/* Photo Upload Area */}
          <div>
            <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1.5">
              Product Picture *
            </label>

            {imageUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#1E2028] aspect-video sm:aspect-2/1 flex items-center justify-center">
                <img
                  src={imageUrl}
                  alt="Product preview"
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute top-2 right-2 px-2.5 py-1 bg-black/75 hover:bg-black text-white text-[11px] font-bold rounded-lg"
                >
                  Change Photo
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-[#E4E4E7] dark:border-[#27272A] hover:border-[#FF6B00] rounded-2xl p-6 text-center cursor-pointer transition-colors bg-[#FAFAFA] dark:bg-[#1E2028]"
              >
                <Upload className="w-8 h-8 text-[#FF6B00] mx-auto mb-2" />
                <span className="text-xs font-bold text-[#111111] dark:text-white block">
                  {isCompressing ? 'Uploading photo...' : 'Tap to Upload Product Photo from Device / PC'}
                </span>
                <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-1 block">
                  PNG, JPG, or WEBP up to 10MB · Clear photo of your real item
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">
              Product Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Handmade Blue Crystal Waist Beads (Set of 2)"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] rounded-xl text-xs sm:text-sm text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
            />
            {titleCheck.blocked && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{titleCheck.reason}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] rounded-xl text-xs bg-white dark:bg-[#1E2028] text-[#111111] dark:text-white focus:border-[#FF6B00] focus:outline-none"
              >
                <option value="beads">Waist Beads & Jewelry</option>
                <option value="fragrance">Perfume Oils & Scents</option>
                <option value="bags">Crochet Bags & Totes</option>
                <option value="fashion">Fashion & Wearables</option>
                <option value="decor">Room Decor & Candles</option>
                <option value="crafts">Art & Handmade Crafts</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={e => setStock(Number(e.target.value))}
                className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-[#111111] dark:text-white rounded-xl text-xs font-bold font-mono-numbers focus:border-[#FF6B00] focus:outline-none"
              />
            </div>
          </div>

          {/* Pricing Box */}
          <div className="p-4 bg-[#F0FDF4] dark:bg-emerald-950/30 border border-[#DCFCE7] dark:border-emerald-800 rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#14532D] dark:text-emerald-300">
                Your Price (₦ You Earn) *
              </label>
              <span className="text-[11px] text-[#166534] dark:text-emerald-200 font-semibold tabular-nums">
                Buyer sees {formatNaira(pricing.displayPrice)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#166534] dark:text-emerald-300">
                  ₦
                </span>
                <input
                  type="number"
                  required
                  min={100}
                  step={50}
                  value={sellerPrice}
                  onChange={e => setSellerPrice(Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-2.5 bg-white dark:bg-[#15161C] border border-[#86EFAC] dark:border-emerald-700 rounded-2xl text-xs sm:text-sm font-black tabular-nums text-[#111111] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#71717A]">
                  ₦
                </span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={compareAtPrice}
                  onChange={e => setCompareAtPrice(e.target.value)}
                  placeholder="Old price (optional discount)"
                  className="w-full pl-8 pr-3 py-2.5 bg-white dark:bg-[#15161C] border border-[#E4E4E7] dark:border-[#27272A] rounded-2xl text-xs font-semibold tabular-nums text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>
            <div className="flex justify-between text-[11px] text-[#166534] dark:text-emerald-300 pt-1">
              <span>{trustCopy.productFeeLabel}:</span>
              <span className="tabular-nums">+{formatNaira(pricing.serviceFee)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">
              Description &amp; Product Details
            </label>
            <textarea
              rows={2}
              placeholder="Describe materials, sizing, color variants, or how you make it..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-[#111111] dark:text-white rounded-2xl text-xs focus:border-[#FF6B00] focus:outline-none"
            />
            {descCheck.blocked && (
              <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{descCheck.reason}</span>
              </p>
            )}
          </div>

          {/* Product Variations (Optional) */}
          <div className="p-3.5 bg-[#FAFAFA] dark:bg-[#1E2028] border border-[#E4E4E7] dark:border-[#27272A] rounded-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#111111] dark:text-white">
                Options &amp; Variations (Optional)
              </span>
              <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                <input
                  type="checkbox"
                  checked={allowsCustomName}
                  onChange={e => setAllowsCustomName(e.target.checked)}
                  className="rounded accent-[#FF6B00]"
                />
                <span>Allow custom name / note</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={availableColors}
                onChange={e => setAvailableColors(e.target.value)}
                placeholder="Colours: Gold, Black..."
                className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white rounded-2xl text-xs focus:border-[#FF6B00] focus:outline-none"
              />
              <input
                type="text"
                value={availableSizes}
                onChange={e => setAvailableSizes(e.target.value)}
                placeholder="Sizes: S, M, L..."
                className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white rounded-2xl text-xs focus:border-[#FF6B00] focus:outline-none"
              />
              <input
                type="text"
                value={availableLengths}
                onChange={e => setAvailableLengths(e.target.value)}
                placeholder='Lengths: 30", 34"...'
                className="w-full px-3 py-2 border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#15161C] text-[#111111] dark:text-white rounded-2xl text-xs focus:border-[#FF6B00] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row gap-2.5 pb-2">
            <button
              type="button"
              disabled={isSellerSuspended || !isSellerVerified || isSubmitting || isCompressing || titleCheck.blocked || descCheck.blocked}
              onClick={() => void submitListing(true)}
              className="sm:w-44 min-h-[44px] py-2.5 bg-[#FAFAFA] dark:bg-[#1E2028] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] text-[#111111] dark:text-white border border-[#E4E4E7] dark:border-[#27272A] font-bold text-xs rounded-full transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Save as Draft</span>
            </button>
            <button
              type="submit"
              disabled={isSellerSuspended || !isSellerVerified || isSubmitting || isCompressing || titleCheck.blocked || descCheck.blocked}
              className="flex-1 min-h-[46px] py-3 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-xs sm:text-sm rounded-full shadow-md transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#9FE870]" />
              <span>
                {!isSellerVerified
                  ? 'Verify NIN to Publish'
                  : isSubmitting
                  ? 'Saving...'
                  : editingProduct
                  ? 'Save & Publish Listing'
                  : `Publish Product in ${areaName.trim() || campusName.trim() || stateName || 'Shop It'}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
