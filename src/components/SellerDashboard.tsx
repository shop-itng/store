import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Product, ProductCategory, Campus, Order } from '../types';
import { formatLocationLabel } from '../data/nigerianLocations';
import { LocationPicker } from './LocationPicker';
import { getPricingBreakdown, formatNaira } from '../utils/pricing';
import { uploadFileToServer } from '../utils/fileUpload';
import {
  Store,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Palmtree,
  ShieldCheck,
  TrendingUp,
  Package,
  AlertTriangle,
  Upload,
  CheckCircle2,
  X,
  Layers,
  Sparkles,
  Truck,
  Camera,
  Clock,
  ArrowRight,
  Inbox,
  Wallet,
} from 'lucide-react';
import { SellerWalletView } from './SellerWalletView';
import { SellerVerificationModal } from './SellerVerificationModal';
import { SellerOnboardingChecklist } from './SellerOnboardingChecklist';
import { UserIdentityBadge } from './UserIdentityBadge';
import { OrderProgressTracker } from './OrderProgressTracker';
import { VerifiedSellerBadge } from './VerifiedSellerBadge';
import { SellerPayoutAccountSection } from './SellerPayoutAccountSection';

export const SellerDashboard: React.FC = () => {
  const {
    currentSeller,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStock,
    toggleVacationMode,
    openProduct,
    orders,
    isOrdersLoading,
    ordersError,
    refreshOrders,
    wallets,
    verificationRequests,
    submitVerificationRequest,
    isVerificationModalOpen,
    openVerificationModal,
    closeVerificationModal,
    updateOrderStatus,
    notify,
    currentUser,
    paymentsEnabled,
    sellerDashboardTab,
    setSellerDashboardTab,
    highlightedOrderId,
    setHighlightedOrderId,
  } = useApp();

  const [dashboardTab, setDashboardTab] = useState<'inventory' | 'orders' | 'wallet'>(
    sellerDashboardTab || 'inventory'
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  React.useEffect(() => {
    if (sellerDashboardTab) {
      setDashboardTab(sellerDashboardTab);
    }
  }, [sellerDashboardTab]);

  React.useEffect(() => {
    if (!highlightedOrderId) return;
    const match = orders.find(o => o.id === highlightedOrderId);
    if (!match) return;
    setDashboardTab('orders');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`seller-order-${match.id}`);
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
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Verification modal state
  const [isVerifModalOpen, setIsVerifModalOpen] = useState(false);

  // Packing proof modal
  const [packingOrder, setPackingOrder] = useState<Order | null>(null);
  const [packPhotoUrl, setPackPhotoUrl] = useState<string>('');
  const [isUploadingPackPhoto, setIsUploadingPackPhoto] = useState(false);

  // Handshake delivery OTP modal
  const [handshakeOrder, setHandshakeOrder] = useState<Order | null>(null);
  const [handshakePin, setHandshakePin] = useState<string>('');

  // Product form state
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState<ProductCategory>('beads');
  const [formSellerPrice, setFormSellerPrice] = useState<number>(3500);
  const [formCompareAtPrice, setFormCompareAtPrice] = useState<string>('');
  const [formStock, setFormStock] = useState<number>(5);
  const [formImage, setFormImage] = useState<string>('');
  const [allowsCustomName, setAllowsCustomName] = useState(false);
  const [availableColors, setAvailableColors] = useState('Pink, Gold, Crystal, Green');
  const [availableSizes, setAvailableSizes] = useState('');
  const [availableLengths, setAvailableLengths] = useState('');
  const [pickupFee, setPickupFee] = useState<number>(0);
  const [pickupLocation, setPickupLocation] = useState('Buyer-arranged delivery');
  const [localDeliveryFee, setLocalDeliveryFee] = useState<number>(0);
  const [minOrderForDelivery, setMinOrderForDelivery] = useState<number>(1000);
  const [formStateName, setFormStateName] = useState(currentSeller?.location?.state || 'Lagos');
  const [formCityName, setFormCityName] = useState(currentSeller?.location?.city || '');
  const [formCampus, setFormCampus] = useState<Campus>(currentSeller?.campus || '');
  const [formAreaName, setFormAreaName] = useState(
    currentSeller?.locationArea || currentSeller?.location?.area || ''
  );

  // Image upload compression simulation
  const [isCompressing, setIsCompressing] = useState(false);

  if (!currentSeller) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <Store className="w-12 h-12 text-slate-400 dark:text-[#71717A] mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Seller Account Required</h2>
        <p className="text-sm text-slate-600 dark:text-[#A1A1AA] mt-1">
          Switch to Seller mode using the top role bar or sign up as a youth maker.
        </p>
      </div>
    );
  }

  const sellerProducts = products.filter(p => p.sellerId === currentSeller.id);
  const lowStockCount = sellerProducts.filter(p => p.stock > 0 && p.stock <= 2).length;
  const soldOutCount = sellerProducts.filter(p => p.stock === 0).length;

  // Filter orders containing items from this seller
  const sellerOrders = orders.filter(o =>
    o.items.some(i => i.sellerId === currentSeller.id)
  );

  // Real wallet balances derived from append-only ledger
  const sellerWallet = wallets[currentSeller.id];
  const pendingEscrowEarnings = sellerWallet?.pendingBalance ?? 0;
  const availableEarnings = sellerWallet?.availableBalance ?? 0;

  // Verification request state
  const existingVerifReq = verificationRequests.find(r => r.sellerId === currentSeller.id || r.sellerId === currentUser?.id);
  const rawStatus = currentSeller.verificationStatus || 'not_started';
  const isVerified = Boolean(
    (currentSeller.isVerifiedSeller && (rawStatus === 'verified' || rawStatus === 'approved')) ||
    currentSeller.isVerifiedSeller ||
    rawStatus === 'verified' ||
    rawStatus === 'approved' ||
    currentSeller.badges?.includes('verified') ||
    currentUser?.sellerProfile?.isVerifiedSeller ||
    currentUser?.sellerProfile?.verificationStatus === 'verified' ||
    currentUser?.sellerProfile?.verificationStatus === 'approved' ||
    (currentUser as any)?.isVerifiedSeller ||
    (currentUser as any)?.verificationStatus === 'verified' ||
    (currentUser as any)?.verificationStatus === 'approved' ||
    existingVerifReq?.status === 'verified' ||
    existingVerifReq?.status === 'approved' ||
    currentUser?.role === 'admin'
  );
  const isVerifPending = !isVerified && (rawStatus === 'pending' || (rawStatus as string) === 'pending_approval' || existingVerifReq?.status === 'pending');
  const isVerifRejected = rawStatus === 'rejected' || existingVerifReq?.status === 'rejected';
  const isVerifNeedsResubmit = rawStatus === 'needs_resubmission' || existingVerifReq?.status === 'needs_resubmission';
  const rejectionReason = currentSeller.verificationRejectionReason || existingVerifReq?.rejectionReason || existingVerifReq?.adminNotes;

  const pricingBreakdown = getPricingBreakdown(formSellerPrice);

  const resetForm = () => {
    setFormTitle('');
    setFormDescription('');
    setFormCategory('beads');
    setFormSellerPrice(3500);
    setFormCompareAtPrice('');
    setFormStock(5);
    setFormImage('');
    setAllowsCustomName(false);
    setAvailableColors('Pink, Gold, Crystal, Green');
    setAvailableSizes('');
    setAvailableLengths('');
    setPickupFee(0);
    setPickupLocation(
      formatLocationLabel([currentSeller.locationArea, currentSeller.campus, currentSeller.location?.state]) ||
        'Buyer-arranged delivery'
    );
    setLocalDeliveryFee(0);
    setMinOrderForDelivery(1000);
    setFormStateName(currentSeller.location?.state || 'Lagos');
    setFormCityName(currentSeller.location?.city || '');
    setFormCampus(currentSeller.campus || '');
    setFormAreaName(currentSeller.locationArea || currentSeller.location?.area || '');
    setEditingProductId(null);
  };

  const openEditModal = (product: Product) => {
    setEditingProductId(product.id);
    setFormTitle(product.title);
    setFormDescription(product.description);
    setFormCategory(product.category);
    setFormSellerPrice(product.sellerPrice);
    setFormCompareAtPrice(
      product.compareAtPrice && product.compareAtPrice > product.displayPrice
        ? String(product.compareAtPrice)
        : ''
    );
    setFormStock(product.stock);
    setFormImage(product.images[0] || '');
    setAllowsCustomName(!!product.customization?.allowsCustomName);
    setAvailableColors(product.customization?.availableColors?.join(', ') || '');
    setAvailableSizes(product.customization?.availableSizes?.join(', ') || '');
    setAvailableLengths(product.customization?.availableLengths?.join(', ') || '');
    setPickupFee(product.delivery.pickupFee);
    setPickupLocation(product.delivery.pickupLocation);
    setLocalDeliveryFee(product.delivery.localDeliveryFee);
    setMinOrderForDelivery(product.delivery.minOrderForDelivery || 1000);
    setFormStateName(product.location?.state || currentSeller.location?.state || 'Lagos');
    setFormCityName(product.location?.city || currentSeller.location?.city || '');
    setFormCampus(product.sellerCampus ?? currentSeller.campus ?? '');
    setFormAreaName(product.locationArea || product.location?.area || '');
    setIsAddModalOpen(true);
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    setIsCompressing(true);
    try {
      const uploaded = await uploadFileToServer(file, 'product');
      setFormImage(uploaded.url);
      notify('Product photo uploaded cleanly!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload photo. Please try again.', 'error');
    } finally {
      setIsCompressing(false);
    }
  };

  const handlePackPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    setIsUploadingPackPhoto(true);
    try {
      const uploaded = await uploadFileToServer(file, 'packed_proof', { orderId: packingOrder?.id });
      setPackPhotoUrl(uploaded.url);
      notify('Packing proof photo uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload packing photo. Please try again.', 'error');
    } finally {
      setIsUploadingPackPhoto(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingProductId && !isVerified && currentUser?.role !== 'admin') {
      if (isVerifPending) {
        notify('Your NIN verification is still Pending review. You can list products once approved.', 'info');
      } else {
        notify('You must complete NIN verification before listing products on Shop It.', 'error');
        setIsAddModalOpen(false);
        setIsVerifModalOpen(true);
      }
      return;
    }

    if (!formImage || formImage.startsWith('blob:')) {
      notify('Please upload a real photo of your handmade product.', 'error');
      return;
    }

    const parseCsv = (raw: string) =>
      raw
        .split(',')
        .map(c => c.trim())
        .filter(Boolean);
    const colorsArray = parseCsv(availableColors);
    const sizesArray = parseCsv(availableSizes);
    const lengthsArray = parseCsv(availableLengths);
    const parsedCompareAt = Number(formCompareAtPrice);
    const validCompareAt =
      Number.isFinite(parsedCompareAt) && parsedCompareAt > pricingBreakdown.displayPrice
        ? parsedCompareAt
        : undefined;

    if (!formCampus.trim() && !formAreaName.trim()) {
      notify('Please choose a Nigerian university or type your area/town.', 'error');
      return;
    }

    const resolvedArea = formAreaName.trim() || formCampus.trim() || formCityName.trim() || formStateName.trim() || 'Nigeria';
    const resolvedLocation = {
      state: formStateName.trim() || 'Lagos',
      city: formCityName.trim() || formStateName.trim() || 'Lagos',
      area: resolvedArea,
    };

    const deliverySetting = {
      allowsPickup: true,
      pickupLocation: formatLocationLabel([resolvedArea, formCampus, formStateName]) || pickupLocation,
      pickupFee: Number(pickupFee),
      allowsLocalDelivery: true,
      localDeliveryFee: Number(localDeliveryFee),
      minOrderForDelivery: Number(minOrderForDelivery),
    };

    if (editingProductId) {
      updateProduct(editingProductId, {
        title: formTitle,
        description: formDescription,
        category: formCategory,
        sellerCampus: formCampus.trim(),
        location: resolvedLocation,
        locationArea: resolvedArea,
        sellerPrice: Number(formSellerPrice),
        compareAtPrice: validCompareAt,
        stock: Number(formStock),
        images: [formImage],
        customization: {
          allowsCustomName,
          availableColors: colorsArray,
          availableSizes: sizesArray.length > 0 ? sizesArray : undefined,
          availableLengths: lengthsArray.length > 0 ? lengthsArray : undefined,
        },
        delivery: deliverySetting,
      });
    } else {
      addProduct({
        sellerId: currentSeller.id,
        sellerShopName: currentSeller.shopName,
        sellerCampus: formCampus.trim(),
        location: resolvedLocation,
        locationArea: resolvedArea,
        sellerBadges: currentSeller.badges,
        title: formTitle,
        description: formDescription,
        category: formCategory,
        sellerPrice: Number(formSellerPrice),
        compareAtPrice: validCompareAt,
        serviceFee: pricingBreakdown.serviceFee,
        displayPrice: pricingBreakdown.displayPrice,
        images: [formImage],
        stock: Number(formStock),
        customization: {
          allowsCustomName,
          availableColors: colorsArray,
          availableSizes: sizesArray.length > 0 ? sizesArray : undefined,
          availableLengths: lengthsArray.length > 0 ? lengthsArray : undefined,
        },
        delivery: deliverySetting,
        isSoldOut: Number(formStock) <= 0,
        isNewArrival: true,
      });
    }

    setIsAddModalOpen(false);
    resetForm();
  };



  const handlePackPhotoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!packingOrder) return;
    if (!packPhotoUrl) {
      notify('Please upload a packing photo before marking the order packed.', 'error');
      return;
    }
    updateOrderStatus(packingOrder.id, 'packed', { packedPhotoUrl: packPhotoUrl });
    setPackingOrder(null);
    setPackPhotoUrl('');
  };

  const handleHandshakeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handshakeOrder) return;
    const cleanPin = handshakePin.trim();
    if (!/^\d{4}$/.test(cleanPin)) {
      notify('Enter the buyer’s 4-digit Handshake OTP to confirm delivery.', 'error');
      return;
    }
    updateOrderStatus(handshakeOrder.id, 'delivered', { handshakeOtp: cleanPin });
    setHandshakeOrder(null);
    setHandshakePin('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-10 space-y-6">
      {/* Top Welcome & Shop Status Header */}
      <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-[#E4E4E7]/80 dark:border-[#27272A] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white break-words">
              {currentSeller.shopName}
            </h1>
            <VerifiedSellerBadge
              isVerified={isVerified}
              tier={currentSeller.verificationTier}
              size="sm"
            />
            <span className="text-xs font-semibold text-emerald-800 dark:text-[#9FE870] bg-emerald-50 dark:bg-[#1E2028] px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-[#27272A] shrink-0">
              Level {currentSeller.level} Seller
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-[#A1A1AA] mt-1 break-words">
            Location: <strong className="text-slate-800 dark:text-white">{formatLocationLabel([currentSeller.locationArea, currentSeller.campus, currentSeller.location?.state]) || 'Nigeria'}</strong> · NIN Status:{' '}
            <strong className="text-slate-800 dark:text-white">
              {isVerified
                ? 'Verified'
                : isVerifPending
                ? 'Pending'
                : isVerifRejected || isVerifNeedsResubmit
                ? 'Rejected'
                : 'Not submitted'}
            </strong>
            {currentSeller.verifiedNinLast4 && (
              <span className="ml-1.5 font-mono text-[11px] text-slate-600 dark:text-[#A1A1AA]">
                (NIN: ***-***-{currentSeller.verifiedNinLast4})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Vacation Mode Toggle */}
          <button
            onClick={() => toggleVacationMode(currentSeller.id)}
            className={`px-4 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 min-h-[44px] ${
              currentSeller.vacationMode
                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                : 'bg-slate-100 dark:bg-[#1E2028] text-slate-700 dark:text-[#A1A1AA] hover:bg-slate-200 dark:hover:bg-[#27272A]'
            }`}
          >
            <Palmtree className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{currentSeller.vacationMode ? 'Vacation Mode ON' : 'Pause Shop'}</span>
          </button>

          {/* Add Product Button (Gated behind NIN Verification) */}
          <button
            disabled={Boolean(currentSeller.isSuspended)}
            onClick={() => {
              if (currentSeller.isSuspended) {
                notify('Your seller shop is currently suspended from listing or selling.', 'error');
                return;
              }
              if (!isVerified && currentUser?.role !== 'admin') {
                if (isVerifPending) {
                  notify('Your NIN verification is Pending review. Listing unlocks as soon as it is approved.', 'info');
                } else {
                  notify('Complete NIN verification before listing products on Shop It.', 'error');
                  setIsVerifModalOpen(true);
                }
                return;
              }
              resetForm();
              setIsAddModalOpen(true);
            }}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-black shadow-md active:scale-[0.98] flex items-center gap-1.5 transition-all min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed ${
              !isVerified && currentUser?.role !== 'admin'
                ? 'bg-stone-200 dark:bg-[#27272A] text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700'
                : 'bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white'
            }`}
          >
            {!isVerified && currentUser?.role !== 'admin' ? (
              <>
                <ShieldCheck className="w-4 h-4 text-[#FF6B00] stroke-[2.5]" />
                <span>{isVerifPending ? 'NIN Pending Review' : 'Verify NIN to List'}</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-[#9FE870] stroke-[3]" />
                <span>List New Craft</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Seller Suspension Notice */}
      {currentSeller.isSuspended && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h3 className="text-sm font-black">Seller Account Suspended</h3>
            <p>
              Your shop is currently suspended from listing new products or receiving new orders.
              {currentSeller.suspensionReason ? ` Reason: ${currentSeller.suspensionReason}` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Seller Onboarding Checklist (Part 2 Item 7: Auto-ticks and hides when complete) */}
      <SellerOnboardingChecklist
        seller={currentSeller}
        wallet={sellerWallet}
        productCount={sellerProducts.length}
        onOpenVerification={() => setIsVerifModalOpen(true)}
        onOpenAddProduct={() => {
          if (currentSeller.isSuspended) return;
          if (!isVerified && currentUser?.role !== 'admin') {
            if (isVerifPending) {
              notify('Your NIN verification is Pending review. Listing unlocks once approved.', 'info');
            } else {
              notify('Complete NIN verification before listing products on Shop It.', 'error');
              setIsVerifModalOpen(true);
            }
            return;
          }
          resetForm();
          setIsAddModalOpen(true);
        }}
        onOpenWallet={() => {
          const el = document.getElementById('seller-payout-account-section');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            setDashboardTab('wallet');
          }
        }}
      />

      {/* Automated Paystack Split Payout Account Section */}
      <SellerPayoutAccountSection />

      {/* 'Get Verified' Badge & Trust Component with Real Identity Check */}
      <div
        className={`p-5 rounded-2xl border-2 transition-all ${
          isVerified
            ? 'bg-emerald-50/80 dark:bg-[#15161C] border-emerald-400 dark:border-emerald-600/50 text-emerald-950 dark:text-emerald-100 shadow-xs'
            : isVerifPending
            ? 'bg-amber-50/80 dark:bg-[#15161C] border-amber-300 dark:border-amber-600/50 text-amber-950 dark:text-amber-100 shadow-xs'
            : isVerifRejected
            ? 'bg-red-50/80 dark:bg-[#15161C] border-red-300 dark:border-red-600/50 text-red-950 dark:text-red-100 shadow-xs'
            : isVerifNeedsResubmit
            ? 'bg-orange-50/80 dark:bg-[#15161C] border-orange-300 dark:border-orange-600/50 text-orange-950 dark:text-orange-100 shadow-xs'
            : 'bg-white dark:bg-[#15161C] border-[#111111] dark:border-[#27272A] shadow-[0_3px_0_#111111] dark:shadow-none'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                isVerified
                  ? 'bg-emerald-500 text-white border-emerald-600'
                  : isVerifPending
                  ? 'bg-amber-500 text-white border-amber-600'
                  : isVerifRejected
                  ? 'bg-red-500 text-white border-red-600'
                  : isVerifNeedsResubmit
                  ? 'bg-orange-500 text-white border-orange-600'
                  : 'bg-[#9FE870] text-[#111111] border-[#111111]'
              }`}
            >
              {isVerified ? (
                <ShieldCheck className="w-6 h-6" />
              ) : isVerifPending ? (
                <Clock className="w-6 h-6" />
              ) : isVerifRejected ? (
                <AlertTriangle className="w-6 h-6 text-white" />
              ) : isVerifNeedsResubmit ? (
                <Camera className="w-6 h-6 text-white" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-[#111111]" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-[#111111] dark:text-white">
                  {isVerified
                    ? 'Verified Artisan Store (NIMC Identity Verified)'
                    : isVerifPending
                    ? 'NIN & Live Selfie Verification Under Review'
                    : isVerifRejected
                    ? 'Identity Verification Rejected'
                    : isVerifNeedsResubmit
                    ? 'Action Required: Resubmit ID or Selfie'
                    : 'Verify Your Seller Identity (NIN & Live Selfie)'}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    isVerified
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                      : isVerifPending
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : isVerifRejected
                      ? 'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-300 border-red-300 dark:border-red-700'
                      : isVerifNeedsResubmit
                      ? 'bg-orange-100 dark:bg-orange-950 text-orange-900 dark:text-orange-300 border-orange-300 dark:border-orange-700'
                      : 'bg-[#FF6B00] text-[#111111] border-[#111111]'
                  }`}
                >
                  {isVerified
                    ? 'Verified'
                    : isVerifPending
                    ? 'Pending'
                    : isVerifRejected
                    ? 'Rejected'
                    : isVerifNeedsResubmit
                    ? 'Resubmit'
                    : 'Not submitted'}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-[#A1A1AA] max-w-2xl leading-relaxed">
                {isVerified
                  ? `Your store is verified under NIMC records (${currentSeller.verifiedLegalName || 'Legal Name'}). The official Verified Maker badge is displayed on your listings and profile.`
                  : isVerifPending
                  ? 'Your 11-digit NIN, document photo, and live camera selfie are currently being verified by our compliance team. Expected turnaround is within 24 hours.'
                  : isVerifRejected
                  ? `Your verification was rejected: ${rejectionReason || 'Document or selfie did not match official identity requirements.'} Please review the issues and resubmit.`
                  : isVerifNeedsResubmit
                  ? `Resubmission requested: ${rejectionReason || 'Please upload a clearer document photo or retake the live camera selfie.'}`
                  : 'To verify seller identity and help prevent counterfeit goods, sellers submit their NIN and live selfie before listing crafts or requesting withdrawals.'}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center">
            {isVerified ? (
              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 rounded-xl text-xs font-black border border-emerald-300 dark:border-emerald-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Verified Seller</span>
              </div>
            ) : isVerifPending ? (
              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 rounded-xl text-xs font-bold border border-amber-300 dark:border-amber-700">
                <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span>Pending Review (24h)</span>
              </div>
            ) : isVerifRejected || isVerifNeedsResubmit ? (
              <button
                type="button"
                onClick={() => setIsVerifModalOpen(true)}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs sm:text-sm font-black border-2 border-[#111111] dark:border-stone-800 shadow-[0_2.5px_0_#111111] dark:shadow-none active:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Resubmit Verification</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsVerifModalOpen(true)}
                className="px-4 py-2.5 bg-[#FF6B00] hover:bg-[#FF7A1A] text-[#111111] rounded-xl text-xs sm:text-sm font-black border-2 border-[#111111] dark:border-stone-800 shadow-[0_2.5px_0_#111111] dark:shadow-none active:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#111111]" />
                <span>Verify with NIN &amp; Selfie</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Escrow & Earnings Wallet Preview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#15161C] p-4 rounded-xl border border-slate-200 dark:border-[#27272A]">
          <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">Pending Order Balance</div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 font-mono-numbers mt-1">
            {formatNaira(pendingEscrowEarnings)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-[#71717A] mt-0.5">
            Moves to Available when buyer confirms
          </div>
        </div>

        <div className="bg-white dark:bg-[#15161C] p-4 rounded-xl border border-slate-200 dark:border-[#27272A]">
          <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">Available to Withdraw</div>
          <div className="text-2xl font-extrabold text-emerald-700 dark:text-[#9FE870] font-mono-numbers mt-1">
            {formatNaira(availableEarnings)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-[#71717A] mt-0.5">
            Opay / Bank transfer ready
          </div>
        </div>

        <div className="bg-white dark:bg-[#15161C] p-4 rounded-xl border border-slate-200 dark:border-[#27272A]">
          <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">Active Orders</div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono-numbers mt-1">
            {sellerOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-[#71717A] mt-0.5">
            Fulfillment in progress
          </div>
        </div>

        <div className="bg-white dark:bg-[#15161C] p-4 rounded-xl border border-slate-200 dark:border-[#27272A]">
          <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">Artisan Rating</div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono-numbers mt-1">
            ★ {currentSeller.rating.toFixed(1)}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-[#71717A] mt-0.5">
            {currentSeller.reviewCount} verified reviews
          </div>
        </div>
      </div>

      {/* Dashboard Section Switcher (Inventory vs Orders vs Wallet) */}
      <div className="flex border-b border-slate-200 dark:border-[#27272A] gap-2 sm:gap-6 text-xs sm:text-sm overflow-x-auto">
        <button
          onClick={() => {
            setDashboardTab('inventory');
            setSellerDashboardTab('inventory');
          }}
          className={`pb-3 font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            dashboardTab === 'inventory'
              ? 'border-[#FF6B00] text-slate-900 dark:text-white'
              : 'border-transparent text-slate-500 dark:text-[#A1A1AA] hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Crafts Catalog ({sellerProducts.length})</span>
        </button>

        <button
          onClick={() => {
            setDashboardTab('orders');
            setSellerDashboardTab('orders');
          }}
          className={`pb-3 font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            dashboardTab === 'orders'
              ? 'border-[#FF6B00] text-slate-900 dark:text-white'
              : 'border-transparent text-slate-500 dark:text-[#A1A1AA] hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Fulfillment ({sellerOrders.length})</span>
          {sellerOrders.filter(o => o.status === 'paid' || o.status === 'confirmed').length > 0 && (
            <span className="w-2 h-2 rounded-full bg-[#FF6B00]" />
          )}
        </button>

        <button
          onClick={() => {
            setDashboardTab('wallet');
            setSellerDashboardTab('wallet');
          }}
          className={`pb-3 font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            dashboardTab === 'wallet'
              ? 'border-[#FF6B00] text-slate-900 dark:text-white'
              : 'border-transparent text-slate-500 dark:text-[#A1A1AA] hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Wallet &amp; Payouts</span>
        </button>
      </div>

      {/* TAB 3: WALLET */}
      {dashboardTab === 'wallet' && <SellerWalletView />}

      {/* TAB 1: INVENTORY */}
      {dashboardTab === 'inventory' && (
        <div className="space-y-6">
          {/* Product Listing NIN Gate Banner */}
          {!isVerified && currentUser?.role !== 'admin' && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-100">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <div>
                  <strong className="block">
                    Product listing locked — NIN status:{' '}
                    {isVerifPending ? 'Pending' : isVerifRejected || isVerifNeedsResubmit ? 'Rejected' : 'Not submitted'}
                  </strong>
                  <span className="text-[11px] text-amber-800 dark:text-amber-300">
                    {isVerifPending
                      ? 'Your NIN documents are under review. Listing new products unlocks automatically once approved.'
                      : 'Verify your 11-digit NIN and live selfie before listing products on Shop It.'}
                  </span>
                </div>
              </div>
              {!isVerifPending && (
                <button
                  type="button"
                  onClick={() => setIsVerifModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#111111] text-white font-bold text-xs shrink-0 hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Complete NIN Verification
                </button>
              )}
            </div>
          )}

          {/* Stock Alerts Warning (if any) */}
          {(lowStockCount > 0 || soldOutCount > 0) && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  <strong>Inventory Notice: </strong>
                  {soldOutCount > 0 && `${soldOutCount} item(s) sold out. `}
                  {lowStockCount > 0 && `${lowStockCount} item(s) have low stock (2 or less).`}
                </span>
              </div>
              <span className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                Sold out items are hidden from search automatically.
              </span>
            </div>
          )}

          {/* Products Inventory List */}
          <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-slate-200 dark:border-[#27272A] overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#27272A] flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Crafts</h2>
              <span className="text-xs text-slate-500 dark:text-[#A1A1AA] font-mono-numbers">
                {sellerProducts.length} items
              </span>
            </div>

            {sellerProducts.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-[#27272A]">
                {sellerProducts.map(product => (
                  <div
                    key={product.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-[#1E2028]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-[#1E2028] overflow-hidden shrink-0 border border-slate-200 dark:border-[#27272A]">
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3
                          onClick={() => openProduct(product.id)}
                          className="text-sm font-bold text-slate-900 dark:text-white hover:underline cursor-pointer truncate"
                        >
                          {product.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-[#A1A1AA] mt-1">
                          <span className="capitalize">{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-800 dark:text-white tabular-nums">
                            You earn: {formatNaira(product.sellerPrice)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500 dark:text-[#A1A1AA] tabular-nums">
                            Display: {formatNaira(product.displayPrice)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                      <button
                        onClick={() => toggleProductStock(product.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors min-h-[36px] ${
                          product.stock > 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-[#9FE870] border border-emerald-200 dark:border-emerald-800'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                        }`}
                        title="Click to toggle quick in-stock / out-of-stock"
                      >
                        {product.stock > 0 ? `${product.stock} in stock` : 'Sold out (Hidden)'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-2 text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E2028] rounded-full min-h-[40px] min-w-[40px] flex items-center justify-center"
                          title="Edit craft"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteProduct(product.id)}
                          className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-full min-h-[40px] min-w-[40px] flex items-center justify-center"
                          title="Delete craft"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-slate-500 dark:text-[#A1A1AA]">
                <Package className="w-8 h-8 text-slate-300 dark:text-[#52525B] mx-auto mb-2" />
                <p className="text-sm">You haven't listed any crafts yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS & ESCROW FULFILLMENT */}
      {dashboardTab === 'orders' && (
        <div className="space-y-4">
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 rounded-2xl text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>
              <strong>Anti-Bypass Privacy Active: </strong>
              You see only the buyer&apos;s <strong>Display Name</strong>, delivery area, and custom choices.
              Before dispatching, upload a quick photo of the packed order to verify fulfillment.
            </span>
          </div>

          {ordersError && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{ordersError}</span>
              </div>
              <button
                type="button"
                onClick={() => void refreshOrders()}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-[#15161C] border border-rose-300 dark:border-rose-700 font-bold shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {isOrdersLoading && sellerOrders.length === 0 ? (
            <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-slate-200 dark:border-[#27272A] p-5 space-y-4 animate-pulse">
              <div className="h-4 w-44 rounded bg-slate-200 dark:bg-[#27272A]" />
              <OrderProgressTracker isLoading compact />
            </div>
          ) : sellerOrders.length > 0 ? (
            <div className="space-y-4">
              {sellerOrders.map(order => {
                const myItems = order.items.filter(i => i.sellerId === currentSeller.id);
                const myEarnings = myItems.reduce((sum, item) => sum + item.sellerPrice * item.quantity, 0);
                const sellerShareAmount =
                  typeof order.sellerShare === 'number' && order.sellerShare > 0
                    ? order.sellerShare
                    : myEarnings;
                const rawPaymentStatus = String(
                  order.paymentStatus ||
                    (order.status === 'pending_payment'
                      ? 'pending_payment'
                      : order.status === 'refunded'
                      ? 'refunded'
                      : 'paid')
                ).toLowerCase();
                const paymentBadge =
                  rawPaymentStatus === 'paid'
                    ? {
                        label: order.isSplitSettled ? 'Paid · Auto-Split' : 'Paid',
                        cls: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-[#9FE870]',
                      }
                    : rawPaymentStatus === 'failed'
                    ? {
                        label: 'Payment Failed',
                        cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300',
                      }
                    : rawPaymentStatus === 'refunded'
                    ? {
                        label: 'Refunded',
                        cls: 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300',
                      }
                    : {
                        label: 'Payment Pending',
                        cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300',
                      };

                return (
                  <div
                    key={order.id}
                    id={`seller-order-${order.id}`}
                    className={`bg-white dark:bg-[#15161C] rounded-3xl border p-5 space-y-4 shadow-xs transition-all ${
                      highlightedOrderId === order.id
                        ? 'border-[#FF6B00] ring-2 ring-[#FF6B00]/30'
                        : 'border-slate-200 dark:border-[#27272A]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#27272A] text-xs">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <strong className="text-slate-900 dark:text-white font-mono">{order.id}</strong>
                        <span className="text-slate-400">·</span>
                        <UserIdentityBadge
                          userId={order.buyerId}
                          profileSlug={order.buyerProfileSlug}
                          displayName={order.buyerDisplayName || 'Buyer'}
                          avatarUrl={order.buyerAvatarUrl}
                          size="xs"
                        />
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 dark:text-[#A1A1AA] truncate max-w-[200px]">{order.deliveryArea}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white font-mono-numbers">
                          {rawPaymentStatus === 'paid' && order.isSplitSettled
                            ? `Paid to Bank: ${formatNaira(sellerShareAmount)}`
                            : `Your Share: ${formatNaira(sellerShareAmount)}`}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${paymentBadge.cls}`}>
                          {paymentBadge.label}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            order.status === 'completed'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-[#9FE870]'
                              : order.status === 'delivered'
                              ? 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300'
                              : order.status === 'confirmed'
                              ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-900 dark:text-sky-300'
                              : order.status === 'paid'
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                              : 'bg-slate-100 dark:bg-[#1E2028] text-slate-800 dark:text-[#D4D4D8]'
                          }`}
                        >
                          {order.status === 'paid' ? 'PLACED' : order.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Items requested */}
                    <div className="space-y-2">
                      {myItems.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#1E2028] overflow-hidden border border-slate-200 dark:border-[#27272A] shrink-0">
                              <img src={item.image} alt={item.title} className="w-full h-full object-cover object-center" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                              {(item.selectedColor || item.customNameText) && (
                                <div className="text-[11px] text-emerald-800 dark:text-[#9FE870] font-medium">
                                  {item.selectedColor && `Color: ${item.selectedColor} `}
                                  {item.customNameText && `· Name: "${item.customNameText}"`}
                                </div>
                              )}
                              <div className="text-[11px] text-slate-500 dark:text-[#A1A1AA] font-mono-numbers">
                                Quantity: {item.quantity} · Delivery: {item.deliveryMethod}
                              </div>
                            </div>
                          </div>

                          <div className="text-right font-mono-numbers font-bold text-slate-800 dark:text-white shrink-0">
                            {formatNaira(item.sellerPrice * item.quantity)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Visual Stage Progress Tracker */}
                    <OrderProgressTracker order={order} viewerRole="seller" paymentsEnabled={paymentsEnabled} compact />

                    {/* Packaging Proof if uploaded */}
                    {order.packedPhotoUrl && (
                      <div className="p-2.5 bg-slate-50 dark:bg-[#1E2028] border border-slate-200 dark:border-[#27272A] rounded-2xl flex items-center gap-3 text-xs">
                        <img
                          src={order.packedPhotoUrl}
                          alt="Packaging proof"
                          className="w-10 h-10 object-cover rounded-xl border border-slate-200 dark:border-[#27272A]"
                        />
                        <span className="text-slate-600 dark:text-[#A1A1AA] text-[11px]">
                          Packaging verified and attached to order receipt.
                        </span>
                      </div>
                    )}

                    {/* Fulfillment Buttons for Seller */}
                    <div className="pt-3 border-t border-slate-100 dark:border-[#27272A] flex flex-wrap items-center justify-end gap-2 text-xs">
                      {order.status === 'paid' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPackPhotoUrl('');
                              setPackingOrder(order);
                            }}
                            className="px-4 py-2.5 bg-slate-100 dark:bg-[#1E2028] hover:bg-slate-200 dark:hover:bg-[#27272A] text-slate-800 dark:text-white font-bold rounded-full flex items-center gap-1.5 transition-colors min-h-[40px]"
                          >
                            <Camera className="w-3.5 h-3.5 shrink-0" />
                            <span>Upload Packing Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(order.id, 'confirmed')}
                            className="px-4 py-2.5 bg-slate-900 dark:bg-[#9FE870] hover:bg-slate-800 dark:hover:bg-[#AEF083] text-white dark:text-[#111111] font-bold rounded-full flex items-center gap-1.5 transition-colors min-h-[40px]"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Confirm Order</span>
                          </button>
                        </>
                      )}

                      {(order.status === 'confirmed' || order.status === 'packed' || order.status === 'shipped') && (
                        <>
                          {!order.packedPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setPackPhotoUrl('');
                                setPackingOrder(order);
                              }}
                              className="px-4 py-2.5 bg-slate-100 dark:bg-[#1E2028] hover:bg-slate-200 dark:hover:bg-[#27272A] text-slate-800 dark:text-white font-bold rounded-full flex items-center gap-1.5 transition-colors min-h-[40px]"
                            >
                              <Camera className="w-3.5 h-3.5 shrink-0" />
                              <span>Upload Packing Photo</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setHandshakePin('');
                              setHandshakeOrder(order);
                            }}
                            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-full flex items-center gap-1.5 transition-colors min-h-[40px]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Mark Delivered (Handshake PIN)</span>
                          </button>
                        </>
                      )}

                      {order.status === 'delivered' && (
                        <span className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                          Delivered · Awaiting buyer confirmation to complete (or 5-day auto-release)
                        </span>
                      )}

                      {order.status === 'completed' && (
                        <span className="text-xs text-emerald-800 dark:text-[#9FE870] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-[#9FE870]" />
                          <span>
                            {order.isSplitSettled
                              ? 'Completed · Settled Automatically to Your Bank via Paystack'
                              : 'Completed · Funds Released to Your Available Balance'}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-slate-200 dark:border-[#27272A] p-12 text-center text-slate-500 dark:text-[#A1A1AA]">
              <Inbox className="w-8 h-8 text-slate-300 dark:text-[#52525B] mx-auto mb-2" />
              <p className="text-sm">No incoming orders yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Packing Photo Upload Modal */}
      {packingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15161C] border border-slate-200 dark:border-[#27272A] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Packaging Verification for #{packingOrder.id}
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA]">
              Per Shop It trust guidelines, upload a quick photo of the packed handmade item before dispatch to protect yourself against disputes.
            </p>
            <form onSubmit={handlePackPhotoSubmit} className="space-y-4 text-xs">
              <label className="block w-full h-40 rounded-2xl bg-slate-100 dark:bg-[#1E2028] overflow-hidden border-2 border-dashed border-slate-300 dark:border-[#27272A] hover:border-[#FF6B00] flex items-center justify-center cursor-pointer transition-colors">
                {packPhotoUrl ? (
                  <img src={packPhotoUrl} alt="Packed proof" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-slate-500 dark:text-[#A1A1AA] px-4">
                    <Upload className="w-6 h-6 mx-auto mb-1 text-slate-400" />
                    <span className="font-bold text-slate-700 dark:text-white block">
                      {isUploadingPackPhoto ? 'Uploading packing photo...' : 'Tap to upload packed order photo'}
                    </span>
                    <span className="text-[11px] text-slate-400">PNG, JPG, WEBP up to 10MB</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePackPhotoUpload}
                  className="hidden"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPackingOrder(null);
                    setPackPhotoUrl('');
                  }}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white rounded-full"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!packPhotoUrl || isUploadingPackPhoto}
                  className="px-5 py-2.5 bg-slate-900 dark:bg-[#9FE870] disabled:bg-slate-400 text-white dark:text-[#111111] font-bold rounded-full hover:bg-slate-800"
                >
                  Confirm &amp; Mark as Packed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Handshake OTP Delivery Confirmation Modal */}
      {handshakeOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#15161C] border border-slate-200 dark:border-[#27272A] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Confirm Handshake Delivery for #{handshakeOrder.id}
            </h3>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA]">
              Ask the buyer for their 4-digit Handshake PIN from their Orders tab to mark delivered and complete the order.
            </p>
            <form onSubmit={handleHandshakeSubmit} className="space-y-4 text-xs">
              <input
                type="text"
                maxLength={4}
                required
                value={handshakePin}
                onChange={e => setHandshakePin(e.target.value.replace(/\D/g, ''))}
                placeholder="4-digit PIN (e.g. 4821)"
                className="w-full h-11 px-4 text-center tracking-[0.4em] text-lg font-black font-mono-numbers rounded-2xl border-2 border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setHandshakeOrder(null);
                    setHandshakePin('');
                  }}
                  className="px-4 py-2 font-medium text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white rounded-full"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-700 text-white font-bold rounded-full hover:bg-emerald-800"
                >
                  Verify PIN &amp; Confirm Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#15161C] border border-slate-200 dark:border-[#27272A] rounded-t-[28px] sm:rounded-3xl max-w-xl w-full p-5 sm:p-6 sm:my-8 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="sm:hidden flex justify-center -mt-1">
              <span className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20" />
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#27272A] pb-3">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingProductId ? 'Edit Product' : 'List a New Handmade Product'}
              </h3>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  resetForm();
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white w-9 h-9 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-[#1E2028]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-[#D4D4D8] block mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="e.g. Handmade Royal Crystal Waist Beads (Set of 2)"
                  className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-[#D4D4D8] block mb-1">
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value as ProductCategory)}
                    className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-[#27272A] text-xs text-slate-900 dark:text-white bg-white dark:bg-[#1E2028]"
                  >
                    <option value="beads">Waist Beads &amp; Jewelry</option>
                    <option value="fragrance">Fragrance &amp; Scents</option>
                    <option value="bags">Crochet &amp; Beaded Bags</option>
                    <option value="fashion">Fashion &amp; Wearables</option>
                    <option value="decor">Room Decor &amp; Candles</option>
                    <option value="crafts">Art &amp; Bespoke Crafts</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-[#D4D4D8] block mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formStock}
                    onChange={e => setFormStock(Number(e.target.value))}
                    className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-slate-900 dark:text-white tabular-nums"
                  />
                  <span className="text-[10px] text-slate-500 dark:text-[#A1A1AA]">Auto-hides if 0</span>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl space-y-2.5">
                <label className="font-bold text-emerald-950 dark:text-emerald-200 block">
                  Your Price (What You Earn in Naira ₦) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                      ₦
                    </span>
                    <input
                      type="number"
                      step={100}
                      min={500}
                      required
                      value={formSellerPrice}
                      onChange={e => setFormSellerPrice(Number(e.target.value))}
                      className="w-full h-11 pl-8 pr-3 rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-[#1E2028] text-xs sm:text-sm font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    />
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                      ₦
                    </span>
                    <input
                      type="number"
                      step={100}
                      min={0}
                      value={formCompareAtPrice}
                      onChange={e => setFormCompareAtPrice(e.target.value)}
                      placeholder="Old price (optional discount)"
                      className="w-full h-11 pl-8 pr-3 rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    />
                  </div>
                </div>

                <div className="pt-2 text-[11px] text-emerald-900 dark:text-emerald-200 space-y-1">
                  <div className="flex justify-between">
                    <span>Your earnings:</span>
                    <strong className="tabular-nums">{formatNaira(pricingBreakdown.sellerPrice)}</strong>
                  </div>
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                    <span>Shop It service fee (tiered):</span>
                    <span className="tabular-nums">+{formatNaira(pricingBreakdown.serviceFee)}</span>
                  </div>
                  <div className="flex justify-between font-bold pt-1 border-t border-emerald-200/80 dark:border-emerald-800/50 text-emerald-950 dark:text-[#9FE870]">
                    <span>Buyer sees this display price:</span>
                    <span className="tabular-nums">{formatNaira(pricingBreakdown.displayPrice)}</span>
                  </div>
                </div>
              </div>

              {/* Photo Upload */}
              <div>
                <label className="font-semibold text-slate-700 dark:text-[#D4D4D8] block mb-1">
                  Product Photo (Auto-compressed for mobile networks)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-[#1E2028] overflow-hidden border border-slate-200 dark:border-[#27272A] shrink-0 flex items-center justify-center">
                    {formImage ? (
                      <img src={formImage} alt="Preview" className="w-full h-full object-cover object-center" />
                    ) : (
                      <Camera className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <label className="flex-1 cursor-pointer border border-dashed border-slate-300 dark:border-[#27272A] rounded-2xl p-3 text-center hover:bg-slate-50 dark:hover:bg-[#1E2028] transition-colors">
                    <div className="flex items-center justify-center gap-1.5 text-slate-600 dark:text-[#D4D4D8] font-medium">
                      <Upload className="w-4 h-4" />
                      <span>{isCompressing ? 'Uploading photo...' : 'Upload Product Photo'}</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProductImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="font-semibold text-slate-700 dark:text-[#D4D4D8] block mb-1">
                  Description &amp; Materials
                </label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Describe your handmade item, thread materials, scents, or styling tips..."
                  className="w-full p-3 rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                />
              </div>

              {/* Item Location (Nigerian University OR Custom Area/Town) */}
              <LocationPicker
                compact
                optional
                label="Item Location (University or Town / Area)"
                helperText="Buyers can filter by your university or custom town/area."
                value={{
                  state: formStateName,
                  city: formCityName,
                  campus: formCampus,
                  area: formAreaName,
                }}
                onChange={next => {
                  setFormStateName(next.state);
                  setFormCityName(next.city);
                  setFormCampus(next.campus);
                  setFormAreaName(next.area);
                }}
              />

              {/* Customization Options */}
              <div className="p-3.5 bg-slate-50 dark:bg-[#1E2028] rounded-2xl border border-slate-200 dark:border-[#27272A] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 dark:text-white">Variations &amp; Customization</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowsCustomName}
                      onChange={e => setAllowsCustomName(e.target.checked)}
                      className="rounded accent-[#FF6B00]"
                    />
                    <span className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">Custom names/initials</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600 dark:text-[#A1A1AA] block mb-1">Colours</label>
                    <input
                      type="text"
                      value={availableColors}
                      onChange={e => setAvailableColors(e.target.value)}
                      placeholder="Gold, Blue, Crystal"
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-[#27272A] text-xs bg-white dark:bg-[#15161C] text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 dark:text-[#A1A1AA] block mb-1">Sizes</label>
                    <input
                      type="text"
                      value={availableSizes}
                      onChange={e => setAvailableSizes(e.target.value)}
                      placeholder="S, M, L, XL"
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-[#27272A] text-xs bg-white dark:bg-[#15161C] text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 dark:text-[#A1A1AA] block mb-1">Lengths</label>
                    <input
                      type="text"
                      value={availableLengths}
                      onChange={e => setAvailableLengths(e.target.value)}
                      placeholder='30", 34", 38"'
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-[#27272A] text-xs bg-white dark:bg-[#15161C] text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-3 border-t border-slate-100 dark:border-[#27272A] pb-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    resetForm();
                  }}
                  className="px-5 py-2.5 rounded-full text-slate-600 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:bg-[#1E2028] font-bold min-h-[42px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompressing}
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 disabled:opacity-50 text-white font-black shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <span>{editingProductId ? 'Save Changes' : 'List Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Real Seller Identity Verification Modal (NIMC NIN + Live Camera Selfie + NDPA 2023) */}
      <SellerVerificationModal
        isOpen={isVerifModalOpen || isVerificationModalOpen}
        onClose={() => {
          setIsVerifModalOpen(false);
          closeVerificationModal();
        }}
      />
    </div>
  );
};
