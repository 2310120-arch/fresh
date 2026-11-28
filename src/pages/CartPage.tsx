import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBasket, Tag, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../shared/money';
import { ProductVisual } from '../components/ui/ProductVisual';

export function CartPage() {
  const {
    locale,
    cartQuote,
    selectedZone,
    couponCode,
    setCouponCode,
    updateCartQty,
    navigate,
    pushToast,
  } = useApp();

  const copy = t(locale);
  const [couponInput, setCouponInput] = useState(couponCode ?? '');
  const items = cartQuote?.items ?? [];

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponInput.trim().toUpperCase();
    setCouponCode(cleaned || null);
    if (cleaned) {
      pushToast(`Checking coupon ${cleaned}...`, 'info');
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#174D35]/10 bg-white p-10 text-center shadow-card">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF3E9] text-[#174D35]">
            <ShoppingBasket className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-[#1C2922]">
            {copy.emptyCartTitle}
          </h1>
          <p className="mt-2 text-sm text-[#78837B]">{copy.emptyCartBody}</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-6 min-h-[46px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white hover:bg-[#003521]"
          >
            {copy.browseShop}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
        {locale === 'bn' ? 'আপনার বাজারের ঝুড়ি' : 'Your Grocery Basket'}
      </h1>
      <p className="mt-1 text-sm text-[#78837B]">
        {selectedZone ? `${locale === 'bn' ? selectedZone.nameBn : selectedZone.nameEn} · ${selectedZone.warehouseName}` : ''}
      </p>

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-12">
        {/* Itemized List */}
        <div className="rounded-2xl border border-[#174D35]/10 bg-white shadow-card lg:col-span-8 divide-y divide-[#174D35]/10">
          {items.map((item) => {
            const discountPct = calculateDiscountPercent(item.unitPricePoisha, item.compareAtPoisha);
            const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
            return (
            <div
              key={`${item.productId}-${item.variantId}`}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="flex items-center gap-4">
                <ProductVisual
                  imageUrl={item.imageUrl}
                  illustrationKey={item.illustrationKey}
                  alt={displayName}
                  eager
                  className="h-20 w-24 shrink-0 rounded-xl"
                />
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${item.slug}`)}
                    className="text-left font-display text-base font-semibold text-[#1C2922] hover:text-[#174D35]"
                  >
                    {displayName}
                  </button>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#78837B]">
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
                        <span className="rounded-full bg-[#F4B942] px-2 py-0.5 text-[10px] font-bold text-[#1C2922] tabular-nums">
                          {discountPct}% OFF
                        </span>
                      </>
                    )}
                    {item.unitType === 'variable_weight' && (
                      <span className="ml-1 text-[#366A24]">· {copy.approxWeightBadge}</span>
                    )}
                  </p>
                  {!item.inStock && (
                    <p className="mt-1 text-xs font-semibold text-[#BA1A1A]">
                      Only {item.availableStock} left in {selectedZone?.nameEn}. Please adjust quantity.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="inline-flex items-center rounded-full border border-[#174D35]/15 bg-[#F7F8F2] p-0.5">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.variantId, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[26px] text-center text-sm font-bold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.variantId, item.quantity + 1)}
                    disabled={item.quantity >= item.availableStock}
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="min-w-[76px] text-right font-display text-base font-bold text-[#174D35] tabular-nums">
                  {formatBDT(item.lineTotalPoisha, locale)}
                </span>

                <button
                  type="button"
                  onClick={() => updateCartQty(item.productId, item.variantId, 0)}
                  aria-label="Remove item"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#78837B] hover:bg-[#FFDAD6] hover:text-[#BA1A1A]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            );
          })}
        </div>

        {/* Summary Card */}
        {cartQuote && (
          <aside className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-4 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">
              {locale === 'bn' ? 'অর্ডারের হিসাব' : 'Order Summary'}
            </h2>

            {/* Coupon Form */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="block text-xs font-semibold text-[#404943]">
                {locale === 'bn' ? 'কুপন কোড' : 'Promo / Coupon Code'}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#78837B]" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="FRESH50 or BANGLA10"
                    className="h-10 w-full rounded-lg border border-[#C0C9C1] pl-9 pr-3 text-xs font-semibold uppercase focus:border-[#174D35] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-[#EAF3E9] px-4 text-xs font-semibold text-[#174D35] hover:bg-[#174D35] hover:text-white transition-colors"
                >
                  {locale === 'bn' ? 'প্রয়োগ' : 'Apply'}
                </button>
              </div>
              {cartQuote.couponMessage && (
                <p
                  className={`text-xs font-medium ${
                    cartQuote.couponDiscountPoisha > 0 ? 'text-[#366A24]' : 'text-[#BA1A1A]'
                  }`}
                >
                  {cartQuote.couponMessage}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['FRESH50', 'BANGLA10', 'FIRSTORDER'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setCouponInput(code);
                      setCouponCode(code);
                    }}
                    className="rounded-md border border-[#174D35]/15 bg-[#F7F8F2] px-2 py-1 text-[11px] font-semibold text-[#174D35] hover:bg-[#EAF3E9]"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </form>

            {/* Server-Computed Line Breakdown */}
            <div className="space-y-2.5 border-t border-[#174D35]/10 pt-4 text-sm">
              <div className="flex justify-between text-[#404943]">
                <span>{locale === 'bn' ? 'পণ্য মূল্য (সাবটোটাল)' : 'Subtotal'}</span>
                <span className="tabular-nums font-medium">{formatBDT(cartQuote.subtotalPoisha, locale)}</span>
              </div>
              {cartQuote.productSavingsPoisha > 0 && (
                <div className="flex justify-between text-[#366A24]">
                  <span>{locale === 'bn' ? 'পণ্য সাশ্রয়' : 'Sale Savings'}</span>
                  <span className="tabular-nums font-medium">
                    -{formatBDT(cartQuote.productSavingsPoisha, locale)}
                  </span>
                </div>
              )}
              {cartQuote.couponDiscountPoisha > 0 && (
                <div className="flex justify-between text-[#366A24]">
                  <span>Coupon ({cartQuote.couponCode})</span>
                  <span className="tabular-nums font-medium">
                    -{formatBDT(cartQuote.couponDiscountPoisha, locale)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#404943]">
                <span>{locale === 'bn' ? 'ডেলিভারি ফি' : 'Standard Delivery'}</span>
                <span className="tabular-nums font-medium">
                  {cartQuote.deliveryFeePoisha === 0
                    ? locale === 'bn'
                      ? 'ফ্রি'
                      : 'Free'
                    : formatBDT(cartQuote.deliveryFeePoisha, locale)}
                </span>
              </div>

              <div className="flex justify-between border-t border-[#174D35]/10 pt-3 text-base font-bold text-[#174D35]">
                <span>{locale === 'bn' ? 'সর্বমোট' : 'Grand Total'}</span>
                <span className="font-display text-lg tabular-nums">
                  {formatBDT(cartQuote.grandTotalPoisha, locale)}
                </span>
              </div>
            </div>

            {!cartQuote.minOrderMet && (
              <div className="rounded-lg bg-[#FFDAD6] p-3 text-xs font-medium text-[#93000A]">
                Minimum order for {selectedZone?.nameEn} is{' '}
                {formatBDT(cartQuote.minOrderPoisha, locale)}.
              </div>
            )}

            <button
              type="button"
              disabled={!cartQuote.minOrderMet || !cartQuote.allInStock}
              onClick={() => navigate('/checkout')}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white hover:bg-[#003521] disabled:bg-[#C0C9C1] disabled:cursor-not-allowed transition-colors"
            >
              <span>{copy.proceedCheckout}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}
