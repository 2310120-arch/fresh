import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Package, Printer, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { calculateDiscountPercent, formatBDT, formatWeightGrams } from '../shared/money';
import type { Order, OrderStatus } from '../shared/types';
import { ProductVisual } from '../components/ui/ProductVisual';

const PIPELINE_STEPS: OrderStatus[] = ['placed', 'confirmed', 'packing', 'out_for_delivery', 'delivered'];

export function OrderConfirmationPage({ orderId }: { orderId: string }) {
  const { locale, navigate } = useApp();
  const copy = t(locale);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrder = () => {
    fetch(`/api/v1/orders/${encodeURIComponent(orderId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setOrder(data?.order ?? null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C2922]">Order not found</h1>
        <button
          type="button"
          onClick={() => navigate('/account')}
          className="mt-4 min-h-[44px] rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white"
        >
          Go to My Orders
        </button>
      </div>
    );
  }

  const currentIdx = PIPELINE_STEPS.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <div className="rounded-2xl border border-[#174D35]/15 bg-white p-6 sm:p-8 shadow-card">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF3E9] text-[#174D35]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#366A24]">
                {copy.orderStatusLabels[order.status]} · {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
              </p>
              <h1 className="font-display text-2xl font-bold text-[#1C2922]">
                Order {order.orderNumber}
              </h1>
              <p className="text-xs text-[#78837B]">
                Slot: {order.slotSnapshot.labelEn} · Zone: {order.zoneName}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadOrder}
              className="min-h-[40px] rounded-lg border border-[#174D35]/20 px-3.5 text-xs font-semibold text-[#174D35] hover:bg-[#EAF3E9]"
            >
              Refresh Status
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#174D35] px-4 text-xs font-semibold text-white"
            >
              <Printer className="h-4 w-4" />
              <span>Print Receipt</span>
            </button>
          </div>
        </div>

        {/* Status Progress Bar */}
        {order.status !== 'cancelled' && (
          <div className="mt-7 grid grid-cols-5 gap-2">
            {PIPELINE_STEPS.map((st, idx) => {
              const reached = currentIdx >= idx;
              const Icon = idx === 2 ? Package : idx === 3 ? Truck : idx === 4 ? CheckCircle2 : Clock;
              return (
                <div key={st} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                      reached ? 'bg-[#174D35] text-white' : 'bg-[#EAF3E9] text-[#78837B]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className={`mt-1.5 text-[11px] font-semibold ${reached ? 'text-[#1C2922]' : 'text-[#78837B]'}`}>
                    {copy.orderStatusLabels[st]}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Line Items */}
        <div className="mt-7 border-t border-[#174D35]/10 pt-5">
          <h2 className="font-display text-base font-bold text-[#1C2922] mb-3">Items & Packed Weights</h2>
          <ul className="divide-y divide-[#174D35]/10 text-sm">
            {order.items.map((item) => {
              const discountPct = calculateDiscountPercent(item.unitPricePoisha, item.compareAtPoisha);
              const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <ProductVisual
                      imageUrl={item.imageUrl}
                      alt={displayName}
                      compact
                      eager
                      className="h-14 w-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1C2922]">
                        {displayName} × {item.orderedQuantity}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#78837B]">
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
                        {item.finalPackedGrams ? (
                          <span className="font-semibold text-[#174D35]">
                            · Final Packed Weight: {formatWeightGrams(item.finalPackedGrams, locale)}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-display font-bold text-[#174D35] tabular-nums">
                    {formatBDT(item.finalLineTotalPoisha, locale)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-[#174D35]/10 pt-4 text-sm">
            <div className="flex justify-between text-[#404943]">
              <span>Original Estimated Total</span>
              <span className="tabular-nums">{formatBDT(order.grandTotalPoisha, locale)}</span>
            </div>
            {order.weightAdjustmentPoisha !== 0 && (
              <div className="flex justify-between text-[#366A24] font-medium">
                <span>Variable-Weight Packing Adjustment</span>
                <span className="tabular-nums">
                  {order.weightAdjustmentPoisha > 0 ? '+' : ''}
                  {formatBDT(order.weightAdjustmentPoisha, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#174D35] pt-1">
              <span>Final Payable Amount</span>
              <span className="font-display text-lg tabular-nums">
                {formatBDT(order.finalTotalPoisha, locale)}
              </span>
            </div>
          </div>
        </div>

        {/* Timeline Audit */}
        <div className="mt-6 border-t border-[#174D35]/10 pt-5">
          <h2 className="font-display text-sm font-bold text-[#1C2922] mb-3">Order Activity Timeline</h2>
          <ul className="space-y-2.5 text-xs">
            {order.timeline.map((ev, i) => (
              <li key={i} className="flex items-start justify-between gap-4 rounded-lg bg-[#F7F8F2] px-3.5 py-2.5">
                <div>
                  <span className="font-semibold text-[#174D35]">{copy.orderStatusLabels[ev.status]}</span>
                  <span className="mx-1.5 text-[#78837B]">·</span>
                  <span className="text-[#1C2922]">{ev.note}</span>
                </div>
                <span className="shrink-0 text-[#78837B] tabular-nums">
                  {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
