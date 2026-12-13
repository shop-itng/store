import React from 'react';
import { useApp } from '../context/AppContext';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import { formatNaira, calculateServiceFee } from '../utils/pricing';
import {
  ArrowLeft,
  Trash2,
  ShoppingBag,
  ShieldCheck,
  AlertCircle,
  Minus,
  Plus,
  Truck,
  Tag,
} from 'lucide-react';

export const CartView: React.FC = () => {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setActiveView,
    openCheckoutModal,
    openProduct,
    notify,
    paymentsEnabled,
    feeSettings,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  const getItemPricing = (item: (typeof cart)[number]) => {
    const unitSeller =
      item.negotiatedUnitPrice !== undefined ? item.negotiatedUnitPrice : item.product.sellerPrice;
    const unitFee =
      item.negotiatedUnitPrice !== undefined
        ? calculateServiceFee(item.negotiatedUnitPrice, feeSettings)
        : item.product.serviceFee;
    return { unitSeller, unitFee, unitDisplay: unitSeller + unitFee };
  };

  const subtotalItems = cart.reduce((sum, item) => sum + getItemPricing(item).unitSeller * item.quantity, 0);
  const totalServiceFees = cart.reduce((sum, item) => sum + getItemPricing(item).unitFee * item.quantity, 0);
  const grandTotal = subtotalItems + totalServiceFees;
  const hasSoldOutItems = cart.some(item => item.product.isSoldOut || item.product.stock <= 0);

  // Group cart items by seller so each seller has an independent Paystack subaccount checkout
  const sellerGroups = React.useMemo(() => {
    const map = new Map<
      string,
      {
        sellerId: string;
        sellerShopName: string;
        hasPayoutAccount: boolean;
        items: typeof cart;
        subtotal: number;
        serviceFees: number;
        total: number;
        hasSoldOut: boolean;
      }
    >();

    for (const item of cart) {
      const sId = item.product.sellerId;
      const existing = map.get(sId);
      const { unitSeller, unitFee } = getItemPricing(item);
      const itemSub = unitSeller * item.quantity;
      const itemFee = unitFee * item.quantity;
      const itemSoldOut = Boolean(item.product.isSoldOut || item.product.stock <= 0);

      if (existing) {
        existing.items.push(item);
        existing.subtotal += itemSub;
        existing.serviceFees += itemFee;
        existing.total += itemSub + itemFee;
        if (itemSoldOut) existing.hasSoldOut = true;
        if (item.product.hasPayoutAccount === false) existing.hasPayoutAccount = false;
      } else {
        map.set(sId, {
          sellerId: sId,
          sellerShopName: item.product.sellerShopName || item.product.sellerDisplayName || 'Seller Shop',
          hasPayoutAccount: item.product.hasPayoutAccount !== false,
          items: [item],
          subtotal: itemSub,
          serviceFees: itemFee,
          total: itemSub + itemFee,
          hasSoldOut: itemSoldOut,
        });
      }
    }

    return Array.from(map.values());
  }, [cart, feeSettings]);

  const { openCheckoutForSeller } = useApp();
  const isMultiSeller = sellerGroups.length > 1;
  const hasMissingPayoutSeller = sellerGroups.some(g => !g.hasPayoutAccount);

  return (
    <div className="max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 pb-24 md:pb-10 space-y-5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveView('catalog')}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Shop More</span>
        </button>

        <div className="flex items-center gap-3">
          {cart.length > 1 && (
            <button
              type="button"
              onClick={() => {
                clearCart();
                notify('Your bag has been cleared.', 'info');
              }}
              className="text-xs font-bold text-[#71717A] dark:text-[#A1A1AA] hover:text-rose-600 transition-colors"
            >
              Clear bag
            </button>
          )}
          <h1 className="text-lg font-extrabold text-[#111111] dark:text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#FF6B00]" />
            <span>My Bag ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </h1>
        </div>
      </div>

      {cart.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-start">
          {/* Cart Items Grouped by Seller */}
          <div className="md:col-span-7 space-y-4 min-w-0">
            {isMultiSeller && (
              <div className="p-3.5 rounded-2xl bg-[#FFF4EC] dark:bg-[#1E2028] border border-[#FED7AA] dark:border-[#FF6B00]/40 text-xs text-[#9A3412] dark:text-amber-200 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-[#111111] dark:text-white">
                    Separate Paystack checkout per seller
                  </strong>
                  <span>
                    Your bag has items from {sellerGroups.length} different shops. Each seller is paid separately so Paystack can settle their share directly to their bank account.
                  </span>
                </div>
              </div>
            )}

            {sellerGroups.map(group => (
              <div
                key={group.sellerId}
                className="bg-white dark:bg-[#15161C] rounded-3xl border border-neutral-200/70 dark:border-[#27272A] p-3.5 sm:p-4 space-y-3 shadow-[0_8px_22px_-16px_rgba(17,17,17,0.16)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-neutral-100 dark:border-[#27272A]">
                  <div>
                    <span className="text-xs font-extrabold text-[#111111] dark:text-white block">
                      {group.sellerShopName}
                    </span>
                    <span className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                      {group.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Total {formatNaira(group.total)}
                    </span>
                  </div>

                  {!group.hasPayoutAccount ? (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-[10px] font-bold">
                      Payout setup pending
                    </span>
                  ) : isMultiSeller ? (
                    <button
                      type="button"
                      disabled={!paymentsEnabled || group.hasSoldOut}
                      onClick={() => openCheckoutForSeller(group.sellerId)}
                      className="px-3.5 py-2 rounded-full bg-[#FF6B00] hover:bg-[#e56000] text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Pay {formatNaira(group.total)}
                    </button>
                  ) : null}
                </div>

                {!group.hasPayoutAccount && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200">
                    This seller has not connected their payout bank account yet. Remove their item(s) or wait until their payout account is active.
                  </div>
                )}

                <div className="space-y-3">
                  {group.items.map(item => {
                    const maxStock = Math.max(1, item.product.stock || 99);
                    const { unitDisplay } = getItemPricing(item);
                    return (
                      <div
                        key={item.id}
                        className="flex gap-3.5 pt-1 first:pt-0"
                      >
                        <button
                          type="button"
                          onClick={() => openProduct(item.product.id)}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-neutral-100 dark:bg-[#1E2028] overflow-hidden shrink-0"
                        >
                          <img
                            src={item.product.images[0]}
                            alt={item.product.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center"
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openProduct(item.product.id)}
                                className="text-left text-xs sm:text-sm font-bold text-[#111111] dark:text-white truncate block max-w-full hover:text-[#FF6B00]"
                              >
                                {item.product.title}
                              </button>
                              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                                {item.product.sellerShopName}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              aria-label={`Remove ${item.product.title}`}
                              className="w-9 h-9 rounded-full text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center shrink-0 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {(item.acceptedOfferId ||
                            item.selectedSize ||
                            item.selectedColor ||
                            item.selectedLength ||
                            item.customNameText ||
                            item.product.isSoldOut ||
                            item.product.stock <= 3) && (
                            <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                              {item.acceptedOfferId && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-[#9FE870] inline-flex items-center gap-1">
                                  <Tag className="w-3 h-3" />
                                  <span>Agreed Chat Offer</span>
                                </span>
                              )}
                              {(item.product.isSoldOut || item.product.stock <= 0) ? (
                                <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                                  Sold out — please remove
                                </span>
                              ) : item.product.stock <= 3 ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                                  Only {item.product.stock} left
                                </span>
                              ) : null}
                              {item.selectedSize && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8]">
                                  Size: {item.selectedSize}
                                </span>
                              )}
                              {item.selectedColor && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8]">
                                  {item.selectedColor}
                                </span>
                              )}
                              {item.selectedLength && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] text-[#3F3F46] dark:text-[#D4D4D8]">
                                  Length: {item.selectedLength}
                                </span>
                              )}
                              {item.customNameText && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FFF4EC] dark:bg-[#FF6B00]/15 text-[#FF6B00]">
                                  &ldquo;{item.customNameText}&rdquo;
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="inline-flex items-center rounded-full bg-[#F4F4F5] dark:bg-[#1E2028] p-0.5">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                                className="w-8 h-8 rounded-full bg-white dark:bg-[#15161C] flex items-center justify-center text-[#111111] dark:text-white shadow-2xs"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-bold tabular-nums text-[#111111] dark:text-white">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                disabled={item.quantity >= maxStock}
                                onClick={() => updateCartQuantity(item.id, Math.min(maxStock, item.quantity + 1))}
                                className="w-8 h-8 rounded-full bg-white dark:bg-[#15161C] flex items-center justify-center text-[#111111] dark:text-white shadow-2xs disabled:opacity-40"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <span className="text-sm font-extrabold text-[#111111] dark:text-white tabular-nums block">
                                {formatNaira(unitDisplay * item.quantity)}
                              </span>
                              {item.negotiatedUnitPrice !== undefined &&
                                item.negotiatedUnitPrice !== item.product.sellerPrice && (
                                  <span className="text-[10px] text-[#71717A] line-through tabular-nums">
                                    {formatNaira(item.product.displayPrice * item.quantity)}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary (Subtotal + Service Fee = Total, NO delivery fee line) */}
          <div className="md:col-span-5 md:sticky md:top-24 bg-white dark:bg-[#15161C] rounded-3xl border border-neutral-200/70 dark:border-[#27272A] p-5 space-y-4 shadow-[0_12px_28px_-18px_rgba(17,17,17,0.16)] min-w-0">
            <h2 className="text-sm font-extrabold text-[#111111] dark:text-white pb-2 border-b border-neutral-100 dark:border-[#27272A]">
              {isMultiSeller ? `Bag Overview (${sellerGroups.length} Sellers)` : 'Order Summary'}
            </h2>

            <div className="space-y-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="tabular-nums font-bold text-[#111111] dark:text-white">
                  {formatNaira(subtotalItems)}
                </span>
              </div>

              <div className="flex justify-between text-emerald-700 dark:text-[#9FE870]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{trustCopy.productFeeLabel}</span>
                </span>
                <span className="tabular-nums font-bold">
                  +{formatNaira(totalServiceFees)}
                </span>
              </div>

              <div className="pt-3 border-t border-neutral-200/80 dark:border-[#27272A] flex justify-between items-baseline text-[#111111] dark:text-white">
                <span className="text-sm font-extrabold">Total</span>
                <span className="text-xl font-extrabold tabular-nums">{formatNaira(grandTotal)}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#FAFAFA] dark:bg-[#1E2028] flex items-center gap-2 text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              <Truck className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span>Delivery is arranged directly with the seller at no extra platform delivery fee.</span>
            </div>

            {!paymentsEnabled && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-semibold">{trustCopy.cartDisabledBanner}</span>
              </div>
            )}

            {hasSoldOutItems && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-semibold">Remove sold-out items before proceeding to checkout.</span>
              </div>
            )}

            {!isMultiSeller && hasMissingPayoutSeller && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-semibold">Checkout is unavailable until this seller saves a payout account.</span>
              </div>
            )}

            {isMultiSeller ? (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#111111] dark:text-white">
                  Pay each shop separately:
                </p>
                {sellerGroups.map(group => (
                  <button
                    key={group.sellerId}
                    type="button"
                    onClick={() => openCheckoutForSeller(group.sellerId)}
                    disabled={!paymentsEnabled || group.hasSoldOut || !group.hasPayoutAccount}
                    className="w-full h-11 btn-brand-primary disabled:opacity-50 disabled:cursor-not-allowed text-xs flex items-center justify-between px-4 gap-2"
                  >
                    <span className="truncate">
                      {!group.hasPayoutAccount
                        ? `${group.sellerShopName} (Payout pending)`
                        : `Pay ${group.sellerShopName}`}
                    </span>
                    <span className="font-extrabold tabular-nums shrink-0">{formatNaira(group.total)}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={openCheckoutModal}
                disabled={!paymentsEnabled || hasSoldOutItems || hasMissingPayoutSeller}
                className="w-full h-12 btn-brand-primary disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{trustCopy.cartProceedLabel}</span>
              </button>
            )}

            <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] text-center leading-relaxed">
              {trustCopy.cartBottomNote}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#15161C] rounded-3xl border border-neutral-200/70 dark:border-[#27272A] p-10 text-center max-w-md mx-auto space-y-4 shadow-[0_14px_34px_-18px_rgba(17,17,17,0.14)]">
          <div className="w-14 h-14 rounded-full bg-[#FFF4EC] dark:bg-[#1E2028] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7 text-[#FF6B00]" />
          </div>
          <h2 className="text-base font-extrabold text-[#111111] dark:text-white">Your bag is empty</h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Browse handmade beads, fragrances, crochet bags, fashion, and crafts from young Nigerian creators.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('catalog')}
            className="px-6 py-3 btn-brand-primary text-xs inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Explore Marketplace</span>
          </button>
        </div>
      )}
    </div>
  );
};
