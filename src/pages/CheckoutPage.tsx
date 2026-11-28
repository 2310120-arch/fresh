import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateDiscountPercent, formatBDT } from '../shared/money';
import type { DeliverySlot, Order, PaymentMethod } from '../shared/types';
import { ProductVisual } from '../components/ui/ProductVisual';

export function CheckoutPage() {
  const {
    locale,
    selectedZone,
    cartItems,
    cartQuote,
    couponCode,
    slotType,
    setSlotType,
    customer,
    clearCart,
    navigate,
    pushToast,
  } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  const defaultAddr = customer?.addresses?.[0];
  const [name, setName] = useState(customer?.name ?? 'Tasnim Rahman');
  const [phone, setPhone] = useState(customer?.phone ?? '01711000111');
  const [area, setArea] = useState(selectedZone?.areas?.[0] ?? '');
  const [streetLine, setStreetLine] = useState(defaultAddr?.streetLine ?? 'House 18, Road 71, Apt 4B');
  const [landmark, setLandmark] = useState(defaultAddr?.landmark ?? 'Near Pink City Shopping Complex');
  const [instructions, setInstructions] = useState(defaultAddr?.instructions ?? 'Call at gate upon arrival');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingGatewayOrder, setPendingGatewayOrder] = useState<{
    order: Order;
    gatewayRef: string;
  } | null>(null);

  const idempotencyKey = useMemo(() => `idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, []);

  useEffect(() => {
    if (!selectedZone) return;
    setArea((prev) => (selectedZone.areas.includes(prev) ? prev : selectedZone.areas[0]));
    fetch(`/api/v1/slots?zoneId=${selectedZone.id}`)
      .then((r) => r.json())
      .then((data) => {
        const list: DeliverySlot[] = data.slots ?? [];
        setSlots(list);
        if (list[0]) {
          setSelectedSlotId(list[0].id);
          setSlotType(list[0].type);
        }
      });
  }, [selectedZone?.id, setSlotType]);

  const activeSlot = slots.find((s) => s.id === selectedSlotId) ?? slots[0];

  const handleSelectSlot = (slot: DeliverySlot) => {
    setSelectedSlotId(slot.id);
    setSlotType(slot.type);
  };

  const validateStep1 = (): boolean => {
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter recipient full name.');
      return false;
    }
    if (!/^(\+?880)?0?1[3-9]\d{8}$/.test(phone.trim())) {
      setError('Please enter a valid Bangladesh mobile number (e.g. 01711000111).');
      return false;
    }
    if (streetLine.trim().length < 5) {
      setError('Please enter your full street / house / apartment address.');
      return false;
    }
    if (!activeSlot) {
      setError('Please choose a delivery slot.');
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey,
          zoneId: selectedZone?.id ?? 'zone-dhaka-north',
          slotId: activeSlot?.id,
          paymentMethod,
          couponCode,
          address: {
            name: name.trim(),
            phone: phone.trim(),
            area,
            streetLine: streetLine.trim(),
            landmark: landmark.trim(),
            instructions: instructions.trim(),
          },
          items: cartItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create order');

      clearCart();
      if (paymentMethod === 'cod') {
        pushToast(`Order ${data.order.orderNumber} confirmed!`, 'success');
        navigate(`/orders/${data.order.id}`);
      } else {
        setPendingGatewayOrder({
          order: data.order,
          gatewayRef: data.paymentSession.gatewayRef,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateGatewayCallback = async (outcome: 'success' | 'failed') => {
    if (!pendingGatewayOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/orders/${pendingGatewayOrder.order.id}/payment-callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      pushToast(
        outcome === 'success'
          ? `Payment verified for ${data.order.orderNumber}`
          : 'Payment cancelled — reserved stock released',
        outcome === 'success' ? 'success' : 'error'
      );
      navigate(`/orders/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gateway verification error');
    } finally {
      setSubmitting(false);
    }
  };

  if (pendingGatewayOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-2xl border border-[#174D35]/15 bg-white p-8 shadow-card text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3E9] text-[#174D35]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#1C2922]">
            SSLCommerz Sandbox · {pendingGatewayOrder.order.paymentMethod.toUpperCase()}
          </h1>
          <p className="mt-2 text-sm text-[#78837B]">
            Gateway Session <span className="font-mono font-semibold">{pendingGatewayOrder.gatewayRef}</span> for Order{' '}
            <span className="font-semibold text-[#1C2922]">{pendingGatewayOrder.order.orderNumber}</span>
          </p>
          <p className="mt-4 font-display text-3xl font-bold text-[#174D35] tabular-nums">
            {formatBDT(pendingGatewayOrder.order.grandTotalPoisha, locale)}
          </p>
          <p className="mt-2 text-xs text-[#78837B]">
            Simulates server-to-server signed callback verification before marking the order paid.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSimulateGatewayCallback('success')}
              className="min-h-[46px] rounded-lg bg-[#174D35] px-4 text-sm font-semibold text-white hover:bg-[#003521] disabled:opacity-50"
            >
              Complete Payment (Success)
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSimulateGatewayCallback('failed')}
              className="min-h-[46px] rounded-lg border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 text-sm font-semibold text-[#93000A] hover:bg-[#ffc6bf] disabled:opacity-50"
            >
              Simulate Failure / Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C2922]">Nothing to check out yet</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-4 min-h-[44px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white"
        >
          Browse Fresh Groceries
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
        {locale === 'bn' ? 'নিরাপদ চেকআউট' : 'Checkout'}
      </h1>

      {/* 3-Step Indicator */}
      <ol className="mt-5 grid grid-cols-3 gap-2 sm:gap-4 rounded-xl border border-[#174D35]/10 bg-white p-3 sm:p-4">
        {[
          { num: 1, title: locale === 'bn' ? '১. ডেলিভারি তথ্য' : '1. Delivery Info' },
          { num: 2, title: locale === 'bn' ? '২. পেমেন্ট মাধ্যম' : '2. Payment Method' },
          { num: 3, title: locale === 'bn' ? '৩. অর্ডার রিভিউ' : '3. Review Order' },
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <li
              key={s.num}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold ${
                active
                  ? 'bg-[#174D35] text-white'
                  : done
                  ? 'bg-[#EAF3E9] text-[#174D35]'
                  : 'text-[#78837B]'
              }`}
            >
              {done && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span className="truncate">{s.title}</span>
            </li>
          );
        })}
      </ol>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-[#BA1A1A]/30 bg-[#FFDAD6] px-4 py-3 text-sm font-medium text-[#93000A]"
        >
          {error}
        </div>
      )}

      <div className="mt-6 grid items-start gap-7 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-8 shadow-card lg:col-span-8">
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-[#174D35]/10 pb-3">
                <MapPin className="h-5 w-5 text-[#174D35]" />
                <h2 className="font-display text-lg font-bold text-[#1C2922]">
                  {locale === 'bn' ? 'ডেলিভারি ঠিকানা ও স্লট' : 'Delivery Address & Time Slot'}
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                    Bangladesh Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01711000111"
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm tabular-nums focus:border-[#174D35] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                    Area (Zone: {selectedZone?.nameEn})
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] bg-white px-3 text-sm focus:border-[#174D35] focus:outline-none"
                  >
                    {(selectedZone?.areas ?? []).map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">Landmark</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Opposite mosque / market"
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                    House, Road & Flat Number
                  </label>
                  <input
                    type="text"
                    value={streetLine}
                    onChange={(e) => setStreetLine(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1C2922] mb-1.5">
                    Rider Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    className="h-11 w-full rounded-lg border border-[#C0C9C1] px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery Slot Picker */}
              <div className="pt-2">
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#1C2922] mb-3">
                  <Clock className="h-4 w-4 text-[#174D35]" />
                  <span>Select Delivery Window</span>
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {slots.map((slot) => {
                    const remaining = slot.capacity - slot.booked;
                    const selected = slot.id === activeSlot?.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={remaining <= 0}
                        onClick={() => handleSelectSlot(slot)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-[#174D35] bg-[#EAF3E9]'
                            : 'border-[#C0C9C1] bg-white hover:border-[#174D35]'
                        } disabled:opacity-50`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#174D35]">
                            {locale === 'bn' ? slot.labelBn : slot.labelEn}
                          </span>
                          <span className="text-[11px] font-semibold text-[#366A24] tabular-nums">
                            {slot.type === 'express'
                              ? `+${formatBDT(selectedZone?.expressExtraPoisha ?? 4000, locale)}`
                              : 'Standard'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#78837B] tabular-nums">
                          {slot.cutoffNote} · {remaining} slots left
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => validateStep1() && setStep(2)}
                  className="min-h-[46px] rounded-lg bg-[#174D35] px-7 text-sm font-semibold text-white hover:bg-[#003521]"
                >
                  Continue to Payment
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-[#174D35]/10 pb-3">
                <Wallet className="h-5 w-5 text-[#174D35]" />
                <h2 className="font-display text-lg font-bold text-[#1C2922]">Choose Payment Method</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: 'cod' as const,
                    title: 'Cash on Delivery (Default)',
                    desc: 'Pay cash or mobile wallet to the rider after checking your groceries.',
                    icon: Truck,
                  },
                  {
                    id: 'bkash' as const,
                    title: 'bKash Wallet',
                    desc: 'Instant digital checkout via verified SSLCommerz sandbox gateway.',
                    icon: Wallet,
                  },
                  {
                    id: 'nagad' as const,
                    title: 'Nagad Wallet',
                    desc: 'Pay securely with your Nagad PIN and OTP.',
                    icon: Wallet,
                  },
                  {
                    id: 'card' as const,
                    title: 'Visa / Mastercard / Amex',
                    desc: '3D-Secure card gateway hosted by SSLCommerz (no card data stored here).',
                    icon: CreditCard,
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  const selected = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                        selected ? 'border-[#174D35] bg-[#EAF3E9]' : 'border-[#C0C9C1] bg-white hover:border-[#174D35]'
                      }`}
                    >
                      <Icon className="h-5 w-5 text-[#174D35] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-[#1C2922]">{m.title}</p>
                        <p className="mt-1 text-xs text-[#78837B]">{m.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[44px] rounded-lg border border-[#C0C9C1] px-5 text-sm font-semibold text-[#1C2922]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="min-h-[46px] rounded-lg bg-[#174D35] px-7 text-sm font-semibold text-white hover:bg-[#003521]"
                >
                  Review Order
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-b border-[#174D35]/10 pb-3">
                <ShieldCheck className="h-5 w-5 text-[#174D35]" />
                <h2 className="font-display text-lg font-bold text-[#1C2922]">Review & Place Order</h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 rounded-xl bg-[#F7F8F2] p-4 text-xs">
                <div>
                  <p className="font-bold text-[#174D35]">Delivering To</p>
                  <p className="mt-1 font-semibold text-[#1C2922]">{name} ({phone})</p>
                  <p className="text-[#404943]">
                    {streetLine}, {area}
                  </p>
                  {landmark && <p className="text-[#78837B]">Landmark: {landmark}</p>}
                </div>
                <div>
                  <p className="font-bold text-[#174D35]">Slot & Payment</p>
                  <p className="mt-1 font-semibold text-[#1C2922]">{activeSlot?.labelEn}</p>
                  <p className="text-[#404943]">
                    Payment: <span className="uppercase font-semibold">{paymentMethod}</span>
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-[#174D35]/10 rounded-xl border border-[#174D35]/10 px-4">
                {cartQuote?.items.map((item) => {
                  const discountPct = calculateDiscountPercent(item.unitPricePoisha, item.compareAtPoisha);
                  const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
                  return (
                    <li key={`${item.productId}-${item.variantId}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductVisual
                          imageUrl={item.imageUrl}
                          illustrationKey={item.illustrationKey}
                          alt={displayName}
                          compact
                          eager
                          className="h-12 w-16 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1C2922]">
                            {displayName} × {item.quantity}
                          </p>
                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#78837B]">
                            <span>{locale === 'bn' ? item.unitLabelBn : item.unitLabelEn}</span>
                            <span>·</span>
                            <span className="font-semibold text-[#174D35] tabular-nums">
                              {formatBDT(item.unitPricePoisha, locale)}
                            </span>
                            {item.compareAtPoisha && item.compareAtPoisha > item.unitPricePoisha && (
                              <>
                                <span className="line-through tabular-nums">
                                  {formatBDT(item.compareAtPoisha, locale)}
                                </span>
                                <span className="rounded-full bg-[#F4B942] px-1.5 py-0.5 text-[10px] font-bold text-[#1C2922] tabular-nums">
                                  {discountPct}% OFF
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-display font-bold text-[#174D35] tabular-nums">
                        {formatBDT(item.lineTotalPoisha, locale)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[44px] rounded-lg border border-[#C0C9C1] px-5 text-sm font-semibold text-[#1C2922]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="min-h-[48px] rounded-lg bg-[#174D35] px-7 text-sm font-semibold text-white hover:bg-[#003521] disabled:opacity-50"
                >
                  {submitting
                    ? 'Placing Order...'
                    : `Place Order · ${formatBDT(cartQuote?.grandTotalPoisha ?? 0, locale)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Totals Sidebar */}
        {cartQuote && (
          <aside className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-4 space-y-3 text-sm">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">Server-Verified Total</h2>
            <div className="flex justify-between text-[#404943]">
              <span>Items ({cartQuote.items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span className="tabular-nums font-medium">{formatBDT(cartQuote.subtotalPoisha, locale)}</span>
            </div>
            {cartQuote.couponDiscountPoisha > 0 && (
              <div className="flex justify-between text-[#366A24]">
                <span>Coupon ({cartQuote.couponCode})</span>
                <span className="tabular-nums font-medium">
                  -{formatBDT(cartQuote.couponDiscountPoisha, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#404943]">
              <span>Delivery Fee</span>
              <span className="tabular-nums font-medium">
                {cartQuote.deliveryFeePoisha === 0 ? 'Free' : formatBDT(cartQuote.deliveryFeePoisha, locale)}
              </span>
            </div>
            {cartQuote.expressFeePoisha > 0 && (
              <div className="flex justify-between text-[#404943]">
                <span>Express Slot Fee</span>
                <span className="tabular-nums font-medium">{formatBDT(cartQuote.expressFeePoisha, locale)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#174D35]/10 pt-3 text-base font-bold text-[#174D35]">
              <span>Payable Total</span>
              <span className="font-display text-lg tabular-nums">
                {formatBDT(cartQuote.grandTotalPoisha, locale)}
              </span>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
