import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import { formatNaira } from '../utils/pricing';
import { CAMPUSES } from '../data/mockData';
import { NIGERIAN_STATES } from '../data/nigerianLocations';
import { Campus, SavedAddress } from '../types';
import {
  X,
  CreditCard,
  Building2,
  PhoneCall,
  ShieldCheck,
  Lock,
  Tag,
  ExternalLink,
  MapPin,
  AlertCircle,
  RefreshCw,
  Plus,
  Check,
  Truck,
  Pencil,
} from 'lucide-react';

type PaymentChannelChoice =
  | 'paystack_card'
  | 'paystack_transfer'
  | 'paystack_ussd';

const PAYMENT_LABELS: Record<PaymentChannelChoice, string> = {
  paystack_card: 'Paystack Card',
  paystack_transfer: 'Paystack Bank Transfer',
  paystack_ussd: 'Paystack USSD',
};

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutModalOpen,
    closeCheckoutModal,
    cart,
    currentUser,
    openAuthModal,
    refreshCurrentUser,
    clearCart,
    setActiveView,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    notify,
    emergencyControls,
    paymentsEnabled,
    savedAddresses,
    saveDeliveryAddresses,
    setLastCompletedOrder,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  const [paymentMethod, setPaymentMethod] = useState<PaymentChannelChoice>('paystack_card');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState('Home / Hostel');
  const [addrRecipient, setAddrRecipient] = useState(currentUser?.name || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState('');
  const [addrState, setAddrState] = useState('Lagos');
  const [addrCampus, setAddrCampus] = useState<Campus>('UNILAG (Akoka)');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrSaving, setAddrSaving] = useState(false);

  const [deliveryAreaNote, setDeliveryAreaNote] = useState('');
  const [buyerEmailInput, setBuyerEmailInput] = useState(currentUser?.email || '');
  const [couponInput, setCouponInput] = useState('');

  // Payment states
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [activePublicKey, setActivePublicKey] = useState<string>(
    (import.meta as any).env?.VITE_PAYSTACK_PUBLIC_KEY || ''
  );
  const [awaitingExternalPayment, setAwaitingExternalPayment] = useState<{
    reference: string;
    authorizationUrl: string;
    assignedOrderId: string;
    expiresAt?: string;
    pricing: any;
  } | null>(null);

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

  const subtotalItems = cart.reduce((sum, item) => sum + item.product.sellerPrice * item.quantity, 0);
  const totalServiceFees = cart.reduce((sum, item) => sum + item.product.serviceFee * item.quantity, 0);
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const grandTotal = Math.max(0, subtotalItems + totalServiceFees - discountAmount);
  const isLiveMode = activePublicKey.startsWith('pk_live_');

  const selectedAddress = savedAddresses.find(a => a.id === selectedAddressId) || null;

  const resetAddressForm = (addr?: SavedAddress) => {
    if (addr) {
      setEditingAddressId(addr.id);
      setAddrLabel(addr.label || 'Delivery Address');
      setAddrRecipient(addr.recipientName || currentUser?.name || '');
      setAddrStreet(addr.street || '');
      setAddrArea(addr.area || '');
      setAddrState(addr.state || 'Lagos');
      setAddrCampus((addr.campus as Campus) || 'UNILAG (Akoka)');
      setAddrLandmark(addr.landmark || '');
    } else {
      setEditingAddressId(null);
      setAddrLabel('Home / Hostel');
      setAddrRecipient(currentUser?.name || '');
      setAddrStreet('');
      setAddrArea('');
      setAddrState('Lagos');
      setAddrCampus((currentUser?.savedDeliveryArea as Campus) || 'UNILAG (Akoka)');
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
      campus: addrCampus,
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

  const finalizeOrder = async (assignedOrderId: string, reference: string, paidAmount?: number) => {
    setLastCompletedOrder({
      orderId: assignedOrderId,
      amountPaid: paidAmount || grandTotal,
      paymentMethod: PAYMENT_LABELS[paymentMethod] || 'Paystack Checkout',
      reference,
      createdAt: new Date().toISOString(),
    });
    clearCart();
    removeCoupon();
    await refreshCurrentUser().catch(() => {});
    setIsProcessing(false);
    setProcessingStage('');
    setAwaitingExternalPayment(null);
    closeCheckoutModal();
    setActiveView('order_success');
    notify(`Order #${assignedOrderId} placed!`, 'success');
  };

  const pollVerification = async (
    reference: string,
    assignedOrderId: string,
    retriesLeft = 6
  ) => {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('shopit_session_token') : null;
      const res = await fetch(`/api/payments/verify/${encodeURIComponent(reference)}`, {
        headers: token ? { Authorization: `Bearer ${token}`, 'x-session-token': token } : {},
        credentials: 'include',
      });
      const data = await res.json();

      if (data.isPaid === true) {
        await finalizeOrder(assignedOrderId, reference, Number(data.amountNaira || grandTotal));
        return;
      }

      if (data.expired === true) {
        setIsProcessing(false);
        setProcessingStage('');
        setAwaitingExternalPayment(null);
        notify('This checkout session expired and reserved stock was released. Please start a fresh checkout.', 'error');
        return;
      }
    } catch {
      // ignore transient network glitch and retry
    }

    if (retriesLeft > 0) {
      setTimeout(() => {
        pollVerification(reference, assignedOrderId, retriesLeft - 1);
      }, 2500);
    } else {
      setIsProcessing(false);
      setProcessingStage('');
      notify('Complete payment on Paystack and tap "Check Payment Status".', 'info');
    }
  };

  const handleCompletePayment = async () => {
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
    setProcessingStage('Reserving stock & creating Paystack checkout...');

    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('shopit_session_token') : null;
      const response = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}`, 'x-session-token': token } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({
          email: cleanBuyerEmail,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity,
            deliveryMethod: 'buyer_arranged',
            selectedColor: item.selectedColor,
            selectedSize: item.selectedSize,
            selectedLength: item.selectedLength,
            customNameText: item.customNameText,
          })),
          campus: selectedAddress?.campus || currentUser.campus || 'Nigeria',
          deliveryArea: activeDeliveryText,
          pickupPoint: selectedAddress?.landmark || deliveryAreaNote.trim() || selectedAddress?.area || 'Buyer arranged',
          couponCode: appliedCoupon?.code,
          paymentMethod,
        }),
      });

      const initData = await response.json();

      if (!response.ok || !initData.status) {
        throw new Error(initData.message || 'Payment initialization failed. Please try again.');
      }

      const payload = initData.data || initData;
      const reference = payload.reference;
      const assignedOrderId = payload.orderId;
      const pricing = payload.pricing;
      const authorizationUrl = payload.authorization_url || payload.authorizationUrl || payload.link || '';
      const pubKey = payload.publicKey || activePublicKey;

      if (pubKey) {
        setActivePublicKey(pubKey);
      }

      setIsProcessing(false);
      setProcessingStage('');
      setAwaitingExternalPayment({
        reference,
        authorizationUrl,
        assignedOrderId,
        expiresAt: payload.expiresAt,
        pricing,
      });

      if (authorizationUrl) {
        notify('Checkout session ready. Complete payment on Paystack, then verify.', 'info');
      }
    } catch (err: any) {
      setIsProcessing(false);
      setProcessingStage('');
      notify(err.message || 'Payment initiation failed. Please try again.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto overflow-x-hidden animate-backdrop">
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-xl w-full p-5 sm:p-7 space-y-4 shadow-2xl relative sm:my-6 border border-neutral-200/70 dark:border-[#27272A] transition-colors animate-modal-enter max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-[#27272A] pb-3.5 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#111111] flex items-center justify-center text-[#9FE870] shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-[#111111] dark:text-white truncate">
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

        {/* Paystack Hosted Checkout / Verify Panel */}
        {awaitingExternalPayment && (
          <div className="p-4 sm:p-5 bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800 rounded-3xl space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/70 dark:border-emerald-800/60">
              <span className="text-xs sm:text-sm font-extrabold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-[#9FE870] animate-spin shrink-0" />
                <span>Complete Paystack Payment</span>
              </span>
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 shrink-0">
                #{awaitingExternalPayment.reference.slice(-8)}
              </span>
            </div>

            <div className="bg-white dark:bg-[#15161C] p-3.5 rounded-2xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">Order ID</span>
                <span className="font-mono font-bold text-[#111111] dark:text-white truncate ml-2">
                  {awaitingExternalPayment.assignedOrderId}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717A]">Total Due</span>
                <span className="font-extrabold tabular-nums text-emerald-600 dark:text-[#9FE870] text-base">
                  {formatNaira(awaitingExternalPayment.pricing?.grandTotalNaira || grandTotal)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {awaitingExternalPayment.authorizationUrl && (
                <a
                  href={awaitingExternalPayment.authorizationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 btn-brand-lime text-xs flex items-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open Paystack Checkout</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsProcessing(true);
                  setProcessingStage('Verifying payment with Paystack...');
                  pollVerification(
                    awaitingExternalPayment.reference,
                    awaitingExternalPayment.assignedOrderId,
                    3
                  );
                }}
                className="px-4 py-2.5 bg-white dark:bg-[#15161C] text-[#111111] dark:text-white border border-neutral-200 dark:border-[#27272A] font-bold rounded-full text-xs flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Check Payment Status</span>
              </button>
            </div>
          </div>
        )}

        {/* Saved Delivery Addresses */}
        <div className="space-y-3 bg-[#FAFAFA] dark:bg-[#1E2028] p-4 rounded-3xl text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#111111] dark:text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF6B00]" />
              <span>Delivery Address</span>
            </span>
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
              className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddressForm ? 'Cancel' : 'Add address'}</span>
            </button>
          </div>

          {/* Saved address cards */}
          {savedAddresses.length > 0 && !showAddressForm && (
            <div className="space-y-2">
              {savedAddresses.map(addr => {
                const isSelected = addr.id === selectedAddressId;
                return (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-white dark:bg-[#15161C] border-[#FF6B00] ring-2 ring-[#FF6B00]/15'
                        : 'bg-white/70 dark:bg-[#15161C]/60 border-neutral-200 dark:border-[#27272A]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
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
                      <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                        {addr.street}, {addr.area}, {addr.state}
                      </p>
                      {addr.landmark && (
                        <p className="text-[10px] text-[#71717A]">Note: {addr.landmark}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          resetAddressForm(addr);
                          setShowAddressForm(true);
                        }}
                        aria-label="Edit address"
                        className="p-1.5 text-neutral-400 hover:text-[#111111] dark:hover:text-white rounded-full"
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

          {/* Inline Add/Edit Address Form */}
          {showAddressForm && (
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#15161C] border border-neutral-200 dark:border-[#27272A] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={e => setAddrLabel(e.target.value)}
                  placeholder="Label (e.g. Hostel, Home)"
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                />
                <input
                  type="text"
                  value={addrRecipient}
                  onChange={e => setAddrRecipient(e.target.value)}
                  placeholder="Recipient name"
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                />
              </div>
              <input
                type="text"
                value={addrStreet}
                onChange={e => setAddrStreet(e.target.value)}
                placeholder="Street, hall, or hostel address *"
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={addrArea}
                  onChange={e => setAddrArea(e.target.value)}
                  placeholder="Area / City (e.g. Akoka, Yaba) *"
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                />
                <select
                  value={addrState}
                  onChange={e => setAddrState(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                >
                  {NIGERIAN_STATES.map(s => (
                    <option key={s.state} value={s.state}>{s.state}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={addrCampus}
                  onChange={e => setAddrCampus(e.target.value as Campus)}
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                >
                  {CAMPUSES.filter(c => c !== 'All Campuses').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={addrLandmark}
                  onChange={e => setAddrLandmark(e.target.value)}
                  placeholder="Landmark (optional)"
                  className="h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-[#FAFAFA] dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white"
                />
              </div>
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

          {/* Delivery arranged by buyer notice (NO delivery options, NO riders) */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#15161C] flex items-center gap-2.5 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
            <Truck className="w-4 h-4 text-[#FF6B00] shrink-0" />
            <span>
              <strong className="text-[#111111] dark:text-white">Delivery arranged by buyer:</strong>{' '}
              Coordinate pickup or dispatch directly with the seller after payment. No delivery fee added.
            </span>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-[#52525B] dark:text-[#A1A1AA] block mb-1">
              Receipt Email Address
            </label>
            <input
              type="email"
              value={buyerEmailInput}
              onChange={e => setBuyerEmailInput(e.target.value)}
              placeholder="name@gmail.com"
              className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#15161C] text-xs text-[#111111] dark:text-white"
            />
          </div>
        </div>

        {/* Promo Code */}
        <div className="flex items-center gap-2">
          {appliedCoupon ? (
            <div className="flex-1 flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-950/35 rounded-2xl text-xs text-emerald-900 dark:text-emerald-200">
              <div className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-[#9FE870]" />
                <span>
                  <strong>{appliedCoupon.code}</strong> ({formatNaira(appliedCoupon.discountAmount)} off)
                </span>
              </div>
              <button
                type="button"
                onClick={removeCoupon}
                className="text-xs text-rose-600 dark:text-rose-400 font-bold"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="flex-1 flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Tag className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={e => setCouponInput(e.target.value)}
                  placeholder="Promo code (optional)"
                  className="w-full h-10 pl-9 pr-3 rounded-full border border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs text-[#111111] dark:text-white uppercase"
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

        {/* Paystack Channels */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-[#111111] dark:text-white">
              Paystack Payment Method
            </label>
            <span className="text-[11px] text-[#71717A]">{trustCopy.checkoutChannelLabel}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'paystack_card' as const, label: 'Card', sub: 'Visa / MC / Verve', icon: CreditCard },
              { id: 'paystack_transfer' as const, label: 'Bank Transfer', sub: 'Instant transfer', icon: Building2 },
              { id: 'paystack_ussd' as const, label: 'USSD', sub: 'Bank code', icon: PhoneCall },
            ].map(ch => {
              const Icon = ch.icon;
              const active = paymentMethod === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setPaymentMethod(ch.id)}
                  className={`p-3 rounded-2xl border flex flex-col items-center justify-center gap-1 text-center transition-all ${
                    active
                      ? 'border-[#FF6B00] bg-[#FFF4EC] dark:bg-[#FF6B00]/15 text-[#111111] dark:text-white'
                      : 'border-neutral-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF6B00]' : 'text-neutral-400'}`} />
                  <span className="text-xs font-extrabold">{ch.label}</span>
                  <span className="text-[10px] text-[#71717A] dark:text-[#A1A1AA] truncate max-w-full">
                    {ch.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Order Summary */}
        <div className="pt-3 border-t border-neutral-100 dark:border-[#27272A] space-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
          <div className="flex justify-between items-center">
            <span>Items Subtotal</span>
            <span className="tabular-nums font-bold text-[#111111] dark:text-white">{formatNaira(subtotalItems)}</span>
          </div>
          <div className="flex justify-between items-center text-emerald-700 dark:text-[#9FE870]">
            <span>{trustCopy.checkoutFeeLabel}</span>
            <span className="tabular-nums font-bold">+{formatNaira(totalServiceFees)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between items-center text-rose-600 font-semibold">
              <span>Promo ({appliedCoupon?.code})</span>
              <span className="tabular-nums font-bold">-{formatNaira(discountAmount)}</span>
            </div>
          )}

          <div className="pt-2.5 border-t border-neutral-200 dark:border-[#27272A] flex justify-between items-baseline text-[#111111] dark:text-white">
            <div>
              <span className="text-sm font-extrabold block">Total via Paystack</span>
              <span className="text-[10px] text-[#71717A]">{trustCopy.checkoutTotalSubnote}</span>
            </div>
            <span className="text-2xl font-extrabold tabular-nums">{formatNaira(grandTotal)}</span>
          </div>
        </div>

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

        {/* Pay Button */}
        <button
          type="button"
          onClick={handleCompletePayment}
          disabled={isProcessing || emergencyControls?.pauseNewOrders || !paymentsEnabled}
          className="w-full h-12 btn-brand-primary disabled:opacity-50 text-sm flex items-center justify-center gap-2"
        >
          {!paymentsEnabled ? (
            <span className="text-xs px-2">{trustCopy.cartProceedLabel}</span>
          ) : isProcessing ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
              <span className="text-xs truncate">{processingStage || 'Connecting to Paystack...'}</span>
            </div>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Pay {formatNaira(grandTotal)} with Paystack</span>
            </>
          )}
        </button>

        <div className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] text-center flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-[#9FE870] shrink-0" />
          <span>{trustCopy.checkoutFooterNote}</span>
        </div>
      </div>
    </div>
  );
};
