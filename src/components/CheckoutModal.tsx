import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import { formatNaira, calculateServiceFee } from '../utils/pricing';
import { LocationPicker } from './LocationPicker';
import { Campus, SavedAddress } from '../types';
import { withCsrfHeaders } from '../utils/csrf';
import {
  X,
  ShieldCheck,
  Lock,
  Tag,
  MapPin,
  AlertCircle,
  Plus,
  Check,
  Truck,
  Pencil,
  ShoppingBag,
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutModalOpen,
    checkoutSellerId,
    closeCheckoutModal,
    cart,
    currentUser,
    openAuthModal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    notify,
    emergencyControls,
    paymentsEnabled,
    savedAddresses,
    saveDeliveryAddresses,
    feeSettings,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState('Home / Hostel');
  const [addrRecipient, setAddrRecipient] = useState(currentUser?.name || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrArea, setAddrArea] = useState(currentUser?.locationArea || '');
  const [addrState, setAddrState] = useState(currentUser?.locationState || 'Lagos');
  const [addrCampus, setAddrCampus] = useState<Campus>((currentUser?.campus as Campus) || '');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrSaving, setAddrSaving] = useState(false);

  const [deliveryAreaNote, setDeliveryAreaNote] = useState('');
  const [buyerEmailInput, setBuyerEmailInput] = useState(currentUser?.email || '');
  const [couponInput, setCouponInput] = useState('');

  // Payment loading states
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [activePublicKey, setActivePublicKey] = useState<string>(
    (import.meta as any).env?.VITE_PAYSTACK_PUBLIC_KEY || ''
  );

  useEffect(() => {
    if (isCheckoutModalOpen) {
      fetch('/api/payments/config')
        .then(r => r.json())
        .then(data => {
          if (data.publicKey) {
            setActivePublicKey(data.publicKey);
          }
        })
        .catch(() => {});
    } else {
      setIsProcessing(false);
      setProcessingStage('');
    }
  }, [isCheckoutModalOpen]);

  useEffect(() => {
    if (currentUser?.email) {
      setBuyerEmailInput(currentUser.email);
    }
    if (currentUser?.name && !addrRecipient) {
      setAddrRecipient(currentUser.name);
    }
  }, [currentUser?.email, currentUser?.name]);

  useEffect(() => {
    if (!isCheckoutModalOpen) return;
    if (savedAddresses.length > 0) {
      const def = savedAddresses.find(a => a.isDefault) || savedAddresses[0];
      setSelectedAddressId(prev =>
        prev && savedAddresses.some(a => a.id === prev) ? prev : def.id
      );
      setShowAddressForm(false);
    } else {
      setSelectedAddressId('');
      setShowAddressForm(true);
    }
  }, [isCheckoutModalOpen, savedAddresses]);

  if (!isCheckoutModalOpen || cart.length === 0) return null;

  const activeSellerId =
    checkoutSellerId && cart.some(i => i.product.sellerId === checkoutSellerId)
      ? checkoutSellerId
      : cart.find(i => i.product.hasPayoutAccount !== false)?.product.sellerId || cart[0].product.sellerId;

  const checkoutItems = cart.filter(i => i.product.sellerId === activeSellerId);
  const remainingOtherSellerItems = cart.filter(i => i.product.sellerId !== activeSellerId);
  const activeSellerShopName =
    checkoutItems[0]?.product.sellerShopName || checkoutItems[0]?.product.sellerDisplayName || 'Seller';
  const sellerMissingPayout = checkoutItems.some(i => i.product.hasPayoutAccount === false);

  const getItemPricing = (item: (typeof cart)[number]) => {
    const unitSeller =
      item.negotiatedUnitPrice !== undefined ? item.negotiatedUnitPrice : item.product.sellerPrice;
    const unitFee =
      item.negotiatedUnitPrice !== undefined
        ? calculateServiceFee(item.negotiatedUnitPrice, feeSettings)
        : item.product.serviceFee;
    return { unitSeller, unitFee };
  };

  const subtotalItems = checkoutItems.reduce((sum, item) => sum + getItemPricing(item).unitSeller * item.quantity, 0);
  const totalServiceFees = checkoutItems.reduce((sum, item) => sum + getItemPricing(item).unitFee * item.quantity, 0);
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const grandTotal = Math.max(0, subtotalItems + totalServiceFees - discountAmount);
  const totalUnits = checkoutItems.reduce((sum, item) => sum + item.quantity, 0);
  const isLiveMode = activePublicKey.startsWith('pk_live_');

  const selectedAddress = savedAddresses.find(a => a.id === selectedAddressId) || null;

  const resetAddressForm = (addr?: SavedAddress) => {
    if (addr) {
      setEditingAddressId(addr.id);
      setAddrLabel(addr.label || 'Delivery Address');
      setAddrRecipient(addr.recipientName || currentUser?.name || '');
      setAddrStreet(addr.street || '');
      setAddrCity('');
      setAddrArea(addr.area || '');
      setAddrState(addr.state || 'Lagos');
      setAddrCampus((addr.campus as Campus) || '');
      setAddrLandmark(addr.landmark || '');
    } else {
      setEditingAddressId(null);
      setAddrLabel('Home / Hostel');
      setAddrRecipient(currentUser?.name || '');
      setAddrStreet('');
      setAddrCity('');
      setAddrArea(currentUser?.locationArea || '');
      setAddrState(currentUser?.locationState || 'Lagos');
      setAddrCampus((currentUser?.campus as Campus) || '');
      setAddrLandmark('');
    }
  };

  const handleSaveAddress = async () => {
    if (!addrStreet.trim() || !addrArea.trim() || !addrState.trim()) {
      notify('Please enter street address, area, and state.', 'error');
      return;
    }
    setAddrSaving(true);
    const nextId = editingAddressId || `addr_${Date.now()}`;
    const newAddr: SavedAddress = {
      id: nextId,
      label: addrLabel.trim() || 'Delivery Address',
      recipientName: addrRecipient.trim() || currentUser?.name || '',
      street: addrStreet.trim(),
      area: addrArea.trim(),
      state: addrState.trim(),
      campus: addrCampus.trim() || undefined,
      landmark: addrLandmark.trim(),
      isDefault: savedAddresses.length === 0 || Boolean(savedAddresses.find(a => a.id === editingAddressId)?.isDefault),
    };
    const nextList = editingAddressId
      ? savedAddresses.map(a => (a.id === editingAddressId ? newAddr : a))
      : [...savedAddresses, newAddr];
    const ok = await saveDeliveryAddresses(nextList);
    setAddrSaving(false);
    if (ok) {
      setSelectedAddressId(nextId);
      setShowAddressForm(false);
      setEditingAddressId(null);
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    await applyCoupon(couponInput, subtotalItems + totalServiceFees);
  };

  const handleCompletePayment = async () => {
    if (isProcessing) return;

    if (!paymentsEnabled) {
      notify(trustCopy.cartDisabledBanner, 'info');
      return;
    }

    if (!currentUser) {
      notify('Please sign in or register an account before paying.', 'info');
      closeCheckoutModal();
      openAuthModal('login');
      return;
    }

    const activeDeliveryText = selectedAddress
      ? `${selectedAddress.street}, ${selectedAddress.area}, ${selectedAddress.state}${
          selectedAddress.landmark ? ` (${selectedAddress.landmark})` : ''
        }`
      : deliveryAreaNote.trim();

    if (!activeDeliveryText) {
      notify('Please select or save a delivery address.', 'error');
      return;
    }

    const cleanBuyerEmail = (buyerEmailInput || currentUser.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanBuyerEmail)) {
      notify('Please enter a valid email address for your payment receipt.', 'error');
      return;
    }

    setIsProcessing(true);
    setProcessingStage('Connecting to Paystack...');

    try {
      const response = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: withCsrfHeaders({
          'Content-Type': 'application/json',
        }),
        credentials: 'include',
        body: JSON.stringify({
          email: cleanBuyerEmail,
          items: checkoutItems.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
            deliveryMethod: 'buyer_arranged',
            selectedColor: item.selectedColor,
            selectedSize: item.selectedSize,
            selectedLength: item.selectedLength,
            customNameText: item.customNameText,
            ...(item.acceptedOfferId ? { acceptedOfferId: item.acceptedOfferId } : {}),
          })),
          campus: selectedAddress?.campus || selectedAddress?.area || currentUser.campus || currentUser.locationArea || 'Nigeria',
          deliveryArea: activeDeliveryText,
          pickupPoint: selectedAddress?.landmark || deliveryAreaNote.trim() || selectedAddress?.area || 'Buyer arranged',
          couponCode: appliedCoupon?.code,
          paymentMethod: 'paystack',
        }),
      });

      const initData = await response.json().catch(() => ({}));

      if (!response.ok || !initData.status) {
        throw new Error(initData.message || 'Payment initialization failed. Please try again.');
      }

      const payload = initData.data || initData;
      const authorizationUrl = payload.authorization_url || payload.authorizationUrl || payload.link || '';
      const pubKey = payload.publicKey || activePublicKey;

      if (pubKey) {
        setActivePublicKey(pubKey);
      }

      if (!authorizationUrl) {
        throw new Error('Paystack checkout URL was not returned. Please try again.');
      }

      setProcessingStage('Opening Paystack checkout...');
      window.location.assign(authorizationUrl);
    } catch (err: any) {
      setIsProcessing(false);
      setProcessingStage('');
      notify(err.message || 'Payment initiation failed. Please try again.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overflow-x-hidden animate-backdrop">
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-xl w-full p-5 sm:p-7 space-y-5 shadow-2xl relative sm:my-6 border border-neutral-200/70 dark:border-[#27272A] transition-colors animate-modal-enter max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-[#27272A] pb-4 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#111111] flex items-center justify-center text-[#9FE870] shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-white truncate">
                  {trustCopy.checkoutTitle}
                </h2>
                <span className="text-[10px] font-bold text-[#111111] bg-[#9FE870] px-2.5 py-0.5 rounded-full shrink-0">
                  {isLiveMode && paymentsEnabled ? 'PAYSTACK LIVE' : trustCopy.checkoutStatusBadge}
                </span>
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                {trustCopy.checkoutSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCheckoutModal}
            aria-label="Close checkout"
            className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded-full hover:bg-neutral-100 dark:hover:bg-[#1E2028] min-h-[40px] min-w-[40px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Delivery Address & Receipt Email */}
        <section className="space-y-3 bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200/60 dark:border-[#27272A] p-4 sm:p-5 rounded-3xl text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111111] dark:text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span>Delivery Address</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                if (showAddressForm) {
                  setShowAddressForm(false);
                } else {
                  resetAddressForm();
                  setShowAddressForm(true);
                }
              }}
              className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddressForm ? 'Cancel' : 'Add address'}</span>
            </button>
          </div>

          {savedAddresses.length > 0 && !showAddressForm && (
            <div className="space-y-2">
              {savedAddresses.map(addr => {
                const isSelected = addr.id === selectedAddressId;
                return (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-white dark:bg-[#15161C] border-[#FF6B00] ring-2 ring-[#FF6B00]/15'
                        : 'bg-white/75 dark:bg-[#15161C]/70 border-neutral-200 dark:border-[#27272A] hover:border-neutral-300'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5 text-left">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-[#111111] dark:text-white">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#9FE870]/40 text-[#111111] dark:text-[#9FE870]">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] leading-snug">
                        {addr.street}, {addr.area}, {addr.state}
                      </p>
                      {addr.landmark && (
                        <p className="text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                          Landmark: {addr.landmark}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          resetAddressForm(addr);
                          setShowAddressForm(true);
                        }}
                        aria-label="Edit address"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-400 hover:text-[#111111] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#1E2028]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          isSelected
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showAddressForm && (
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={e => setAddrLabel(e.target.value)}
                  placeholder="Label (e.g. Hostel, Home)"
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
                />
                <input
                  type="text"
                  value={addrRecipient}
                  onChange={e => setAddrRecipient(e.target.value)}
                  placeholder="Recipient name"
                  className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <input
                type="text"
                value={addrStreet}
                onChange={e => setAddrStreet(e.target.value)}
                placeholder="Street, hall, or hostel address *"
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              />
              <LocationPicker
                optional
                compact
                value={{
                  state: addrState,
                  city: addrCity,
                  campus: addrCampus,
                  area: addrArea,
                }}
                onChange={loc => {
                  setAddrState(loc.state);
                  setAddrCity(loc.city);
                  setAddrCampus(loc.campus);
                  setAddrArea(loc.area);
                }}
                label="State, University (Optional) & Area / Town"
                areaPlaceholder="e.g. Enter your town, area or neighborhood"
              />
              <input
                type="text"
                value={addrLandmark}
                onChange={e => setAddrLandmark(e.target.value)}
                placeholder="Nearest landmark (optional)"
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
              />
              <button
                type="button"
                disabled={addrSaving}
                onClick={() => void handleSaveAddress()}
                className="w-full h-10 btn-brand-dark text-xs"
              >
                {addrSaving ? 'Saving Address...' : 'Save & Use This Address'}
              </button>
            </div>
          )}

          {!showAddressForm && savedAddresses.length === 0 && (
            <input
              type="text"
              value={deliveryAreaNote}
              onChange={e => setDeliveryAreaNote(e.target.value)}
              placeholder="Enter delivery area or meetup point"
              className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#15161C] text-xs text-[#111111] dark:text-white"
            />
          )}

          <div className="p-3 rounded-2xl bg-white dark:bg-[#15161C] border border-neutral-200/60 dark:border-[#27272A] flex items-center gap-2.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
            <Truck className="w-4 h-4 text-[#FF6B00] shrink-0" />
            <span>
              <strong className="text-[#111111] dark:text-white">Delivery arranged by buyer:</strong>{' '}
              Coordinate pickup or dispatch directly with the seller after payment.
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#52525B] dark:text-[#A1A1AA] block">
              Receipt Email Address
            </label>
            <input
              type="email"
              value={buyerEmailInput}
              onChange={e => setBuyerEmailInput(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full h-10 px-3.5 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#15161C] text-xs text-[#111111] dark:text-white focus:outline-none focus:border-[#FF6B00]"
            />
          </div>
        </section>

        {/* 2. Clean Itemized Order Summary */}
        <section className="space-y-3.5 bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200/60 dark:border-[#27272A] p-4 sm:p-5 rounded-3xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111111] dark:text-white flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>Order Summary · {activeSellerShopName}</span>
              </h3>
              {remainingOtherSellerItems.length > 0 && (
                <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                  Paying for {activeSellerShopName} only. Your other {remainingOtherSellerItems.length} item(s) remain in your bag for separate checkout.
                </p>
              )}
            </div>
            <span className="text-[11px] font-bold text-[#71717A] dark:text-[#A1A1AA] tabular-nums shrink-0">
              {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
            </span>
          </div>

          {/* Itemized list */}
          <div className="space-y-2.5 max-h-48 overflow-y-auto pr-0.5">
            {checkoutItems.map(item => {
              const { unitSeller } = getItemPricing(item);
              const variantParts = [
                item.selectedColor,
                item.selectedSize ? `Size ${item.selectedSize}` : '',
                item.selectedLength ? `Length ${item.selectedLength}` : '',
                item.customNameText ? `"${item.customNameText}"` : '',
              ].filter(Boolean);
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-white dark:bg-[#15161C] border border-neutral-200/60 dark:border-[#27272A]"
                >
                  <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-[#1E2028] overflow-hidden shrink-0">
                    <img
                      src={item.product.images[0]}
                      alt={item.product.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-[#111111] dark:text-white truncate">
                        {item.product.title}
                      </p>
                      {item.acceptedOfferId && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-[#9FE870] text-[9px] font-bold">
                          Agreed Offer
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                      Qty {item.quantity}
                      {variantParts.length > 0 ? ` · ${variantParts.join(', ')}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#111111] dark:text-white tabular-nums shrink-0">
                    {formatNaira(unitSeller * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Promo Code */}
          <div className="flex items-center gap-2 pt-1">
            {appliedCoupon ? (
              <div className="flex-1 flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl text-xs text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-[#9FE870] shrink-0" />
                  <span className="truncate">
                    <strong>{appliedCoupon.code}</strong> ({formatNaira(appliedCoupon.discountAmount)} off)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs text-rose-600 dark:text-rose-400 font-bold shrink-0 ml-2"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex-1 flex gap-2">
                <div className="relative flex-1 min-w-0">
                  <Tag className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                    placeholder="Promo code (optional)"
                    className="w-full h-10 pl-9 pr-3 rounded-full border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#15161C] text-xs text-[#111111] dark:text-white uppercase focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 h-10 btn-brand-dark text-xs shrink-0"
                >
                  Apply
                </button>
              </form>
            )}
          </div>

          {/* Totals breakdown */}
          <div className="pt-3 border-t border-neutral-200/80 dark:border-[#27272A] space-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <div className="flex justify-between items-center gap-2">
              <span>Items Subtotal</span>
              <span className="tabular-nums font-bold text-[#111111] dark:text-white">
                {formatNaira(subtotalItems)}
              </span>
            </div>
            <div className="flex justify-between items-center gap-2 text-emerald-700 dark:text-[#9FE870]">
              <span>{trustCopy.checkoutFeeLabel}</span>
              <span className="tabular-nums font-bold">+{formatNaira(totalServiceFees)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between items-center gap-2 text-rose-600 dark:text-rose-400 font-semibold">
                <span>Promo ({appliedCoupon?.code})</span>
                <span className="tabular-nums font-bold">-{formatNaira(discountAmount)}</span>
              </div>
            )}

            <div className="pt-3 border-t border-neutral-200 dark:border-[#27272A] flex justify-between items-baseline gap-3 text-[#111111] dark:text-white">
              <div>
                <span className="text-sm font-extrabold block">Total</span>
                <span className="text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                  {trustCopy.checkoutTotalSubnote}
                </span>
              </div>
              <span className="text-2xl font-extrabold tabular-nums">{formatNaira(grandTotal)}</span>
            </div>
          </div>
        </section>

        {!paymentsEnabled && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">{trustCopy.cartDisabledBanner}</span>
          </div>
        )}

        {emergencyControls?.pauseNewOrders && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs text-rose-900 dark:text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>New checkouts are temporarily paused for maintenance.</span>
          </div>
        )}

        {sellerMissingPayout && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold">
              {activeSellerShopName} has not saved a payout account yet, so checkout is disabled.
            </span>
          </div>
        )}

        {/* Prominent 1-Click Pay with Paystack CTA */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => void handleCompletePayment()}
            disabled={isProcessing || emergencyControls?.pauseNewOrders || !paymentsEnabled || sellerMissingPayout}
            className="w-full h-12 sm:h-13 btn-brand-primary disabled:opacity-50 text-sm flex items-center justify-center gap-2"
          >
            {!paymentsEnabled ? (
              <span className="text-xs px-2">{trustCopy.cartProceedLabel}</span>
            ) : isProcessing ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                <span className="text-xs sm:text-sm truncate">{processingStage || 'Connecting to Paystack...'}</span>
              </div>
            ) : (
              <>
                <Lock className="w-4 h-4 shrink-0" />
                <span>Pay {formatNaira(grandTotal)} with Paystack</span>
              </>
            )}
          </button>

          <div className="rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] border border-neutral-200/70 dark:border-[#27272A] px-3 py-2.5 space-y-2">
            <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] text-center flex items-center justify-center gap-1.5 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-[#9FE870] shrink-0" />
              <span>Pay securely on Paystack with any Nigerian method:</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {['Card', 'Bank Transfer', 'USSD'].map(
                method => (
                  <span
                    key={method}
                    className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] text-[10px] font-bold text-[#111111] dark:text-[#E4E4E7]"
                  >
                    {method}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
