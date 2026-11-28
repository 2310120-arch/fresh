import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBasket, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../../shared/money';
import { ProductVisual } from './ProductVisual';

export function CartDrawer() {
  const {
    locale,
    isCartDrawerOpen,
    setCartDrawerOpen,
    cartQuote,
    selectedZone,
    updateCartQty,
    navigate,
  } = useApp();

  if (!isCartDrawerOpen) return null;

  const copy = t(locale);
  const items = cartQuote?.items ?? [];
  const freeThreshold = selectedZone?.freeDeliveryThresholdPoisha ?? 150000;
  const progressPct = cartQuote
    ? Math.min(100, Math.round((cartQuote.subtotalPoisha / freeThreshold) * 100))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping basket">
      <div className="fixed inset-0 bg-[#1C2922]/45 transition-opacity" onClick={() => setCartDrawerOpen(false)} />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-[#F7F8F2] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#174D35]/10 bg-white px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1C2922]">
              {copy.cart} ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>
            <p className="text-xs text-[#78837B]">
              {selectedZone ? (locale === 'bn' ? selectedZone.nameBn : selectedZone.nameEn) : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close basket"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#174D35]/10 text-[#1C2922] hover:bg-[#EAF3E9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && cartQuote && (
          <div className="border-b border-[#174D35]/10 bg-[#EAF3E9] px-5 py-3">
            <div className="flex items-center justify-between text-xs font-medium text-[#174D35]">
              {cartQuote.amountToFreeDeliveryPoisha > 0 ? (
                <span>
                  {locale === 'bn'
                    ? `ফ্রি ডেলিভারির জন্য আরও ${formatBDT(cartQuote.amountToFreeDeliveryPoisha, locale)} যোগ করুন`
                    : `Add ${formatBDT(cartQuote.amountToFreeDeliveryPoisha, locale)} more for free delivery`}
                </span>
              ) : (
                <span className="font-semibold">
                  {locale === 'bn' ? 'আপনি ফ্রি ডেলিভারি আনলক করেছেন!' : 'Free standard delivery unlocked'}
                </span>
              )}
              <span className="tabular-nums font-bold">{progressPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-[#174D35] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF3E9] text-[#174D35]">
                <ShoppingBasket className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#1C2922]">
                {copy.emptyCartTitle}
              </h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#78837B]">{copy.emptyCartBody}</p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 rounded-lg bg-[#174D35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#003521]"
              >
                {copy.browseShop}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#174D35]/10 rounded-xl bg-white border border-[#174D35]/10 px-4">
              {items.map((item) => {
                const discountPct = calculateDiscountPercent(item.unitPricePoisha, item.compareAtPoisha);
                const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
                return (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3.5 py-3.5">
                  <ProductVisual
                    imageUrl={item.imageUrl}
                    illustrationKey={item.illustrationKey}
                    alt={displayName}
                    compact
                    eager
                    className="h-14 w-16 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCartDrawerOpen(false);
                        navigate(`/product/${item.slug}`);
                      }}
                      className="text-left text-sm font-semibold text-[#1C2922] line-clamp-1 hover:text-[#174D35]"
                    >
                      {displayName}
                    </button>
                    <p className="text-xs text-[#78837B] flex flex-wrap items-center gap-1.5">
                      <span>{locale === 'bn' ? item.unitLabelBn : item.unitLabelEn}</span>
                      <span>·</span>
                      <span className="tabular-nums font-semibold text-[#174D35]">
                        {formatBDT(item.unitPricePoisha, locale)}
                      </span>
                      {item.compareAtPoisha && item.compareAtPoisha > item.unitPricePoisha && (
                        <>
                          <span className="tabular-nums line-through text-[#78837B]">
                            {formatBDT(item.compareAtPoisha, locale)}
                          </span>
                          <span className="rounded-full bg-[#F4B942] px-1.5 py-0.5 text-[10px] font-bold text-[#1C2922] tabular-nums">
                            {discountPct}% OFF
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="inline-flex items-center rounded-full border border-[#174D35]/15 bg-[#F7F8F2]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variantId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#174D35] hover:bg-[#EAF3E9]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[20px] text-center text-xs font-bold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.variantId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#174D35] hover:bg-[#EAF3E9]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.variantId, 0)}
                      aria-label="Remove item"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#78837B] hover:bg-[#FFDAD6] hover:text-[#BA1A1A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Summary Footer */}
        {items.length > 0 && cartQuote && (
          <div className="border-t border-[#174D35]/10 bg-white p-5 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#404943]">
                <span>{locale === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="tabular-nums font-medium">{formatBDT(cartQuote.subtotalPoisha, locale)}</span>
              </div>
              <div className="flex justify-between text-[#404943]">
                <span>{locale === 'bn' ? 'ডেলিভারি ফি' : 'Delivery Fee'}</span>
                <span className="tabular-nums font-medium">
                  {cartQuote.deliveryFeePoisha === 0
                    ? locale === 'bn'
                      ? 'ফ্রি'
                      : 'Free'
                    : formatBDT(cartQuote.deliveryFeePoisha, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#174D35]/10 pt-2 text-base font-bold text-[#174D35]">
                <span>{locale === 'bn' ? 'সর্বমোট' : 'Estimated Total'}</span>
                <span className="font-display tabular-nums">{formatBDT(cartQuote.grandTotalPoisha, locale)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="min-h-[44px] rounded-lg border border-[#174D35]/20 bg-[#EAF3E9] px-4 text-sm font-semibold text-[#174D35] hover:bg-[#d7e6db] transition-colors"
              >
                {locale === 'bn' ? 'ঝুড়ি দেখুন' : 'View Basket'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#174D35] px-4 text-sm font-semibold text-white hover:bg-[#003521] transition-colors"
              >
                <span>{locale === 'bn' ? 'চেকআউট' : 'Checkout'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
