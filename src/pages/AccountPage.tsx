import React, { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, RefreshCw, RotateCcw, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../shared/money';
import type { Order } from '../shared/types';
import { ProductVisual } from '../components/ui/ProductVisual';

export function AccountPage() {
  const { locale, customer, setCustomer, setAuthModalOpen, addToCart, navigate, pushToast } = useApp();
  const copy = t(locale);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const loadOrders = () => {
    setLoading(true);
    fetch('/api/v1/orders')
      .then((r) => r.json())
      .then((data) => setOrders(data.orders ?? []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleReorder = (order: Order) => {
    for (const item of order.items) {
      addToCart(item.productId, item.variantId, item.orderedQuantity, item.nameEn);
    }
    navigate('/cart');
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrderId || !returnReason.trim()) return;
    try {
      const res = await fetch(`/api/v1/orders/${returnOrderId}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: returnReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrders((prev) => prev.map((o) => (o.id === data.order.id ? data.order : o)));
      setReturnOrderId(null);
      setReturnReason('');
      pushToast('Return request submitted for quality review.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Return failed', 'error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setCustomer(null);
    pushToast('Signed out', 'info');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3E9] text-[#174D35]">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1C2922]">
              {customer ? customer.name : 'Guest Shopper'}
            </h1>
            <p className="text-sm text-[#78837B] tabular-nums">
              {customer
                ? `${customer.phone} · ${customer.phoneVerified ? 'OTP Verified' : 'Unverified'} · ${customer.orderCount} orders`
                : 'Sign in with Phone OTP to sync addresses'}
            </p>
          </div>
        </div>

        <div className="flex gap-2.5">
          {!customer ? (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="min-h-[42px] rounded-lg bg-[#174D35] px-5 text-xs font-semibold text-white"
            >
              Sign In with OTP
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-[#C0C9C1] px-4 text-xs font-semibold text-[#1C2922] hover:bg-[#F7F8F2]"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-7 lg:grid-cols-12">
        {/* Orders */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#1C2922]">My Orders & Tracking</h2>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174D35] hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="h-44 animate-pulse rounded-2xl bg-white" />
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-[#174D35]/10 bg-white p-10 text-center">
              <Package className="mx-auto h-8 w-8 text-[#78837B]" />
              <p className="mt-3 text-sm text-[#78837B]">No orders placed yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#174D35]/10 bg-white p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#174D35]/10 pb-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${ord.id}`)}
                        className="font-display text-base font-bold text-[#174D35] hover:underline"
                      >
                        {ord.orderNumber}
                      </button>
                      <p className="text-xs text-[#78837B]">
                        {ord.slotSnapshot.labelEn} · {ord.items.length} items ·{' '}
                        <span className="uppercase">{ord.paymentMethod}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block rounded-full bg-[#EAF3E9] px-3 py-1 text-xs font-semibold text-[#174D35]">
                        {copy.orderStatusLabels[ord.status]}
                      </span>
                      <p className="mt-1 font-display text-base font-bold text-[#1C2922] tabular-nums">
                        {formatBDT(ord.finalTotalPoisha, locale)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {ord.items.map((item) => {
                      const discountPct = calculateDiscountPercent(item.unitPricePoisha, item.compareAtPoisha);
                      const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate(`/product/${item.slug}`)}
                          className="flex items-center gap-2.5 rounded-xl border border-[#174D35]/10 bg-[#F7F8F2] p-2 text-left hover:border-[#174D35]/30 transition-colors"
                        >
                          <ProductVisual
                            imageUrl={item.imageUrl}
                            alt={displayName}
                            compact
                            className="h-11 w-14 shrink-0 rounded-lg"
                          />
                          <div className="min-w-0 flex-1 text-xs">
                            <p className="truncate font-semibold text-[#1C2922]">
                              {displayName} × {item.orderedQuantity}
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#78837B]">
                              <span>{locale === 'bn' ? item.unitLabelBn : item.unitLabelEn}</span>
                              <span>·</span>
                              <span className="font-semibold text-[#174D35] tabular-nums">
                                {formatBDT(item.finalLineTotalPoisha, locale)}
                              </span>
                              {item.compareAtPoisha && item.compareAtPoisha > item.unitPricePoisha && (
                                <span className="rounded-full bg-[#F4B942] px-1.5 py-0.5 text-[9px] font-bold text-[#1C2922] tabular-nums">
                                  {discountPct}% OFF
                                </span>
                              )}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => navigate(`/orders/${ord.id}`)}
                        className="min-h-[36px] rounded-lg border border-[#174D35]/20 px-3 font-semibold text-[#174D35] hover:bg-[#EAF3E9]"
                      >
                        Track Status
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorder(ord)}
                        className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#EAF3E9] px-3 font-semibold text-[#174D35] hover:bg-[#174D35] hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reorder</span>
                      </button>
                      {!ord.returnRequested && ord.status === 'delivered' && (
                        <button
                          type="button"
                          onClick={() => setReturnOrderId(ord.id)}
                          className="min-h-[36px] rounded-lg border border-[#C0C9C1] px-3 font-semibold text-[#404943] hover:bg-[#F7F8F2]"
                        >
                          Request Return
                        </button>
                      )}
                  </div>
                  {ord.returnRequested && (
                    <p className="mt-2 rounded-lg bg-[#EAF3E9] px-3 py-1.5 text-xs text-[#174D35]">
                      Return requested ({ord.returnRequested.status}): {ord.returnRequested.reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saved Addresses */}
        <aside className="space-y-4 lg:col-span-4">
          <h2 className="font-display text-xl font-bold text-[#1C2922]">Saved Addresses</h2>
          <div className="space-y-3">
            {(customer?.addresses ?? []).map((addr) => (
              <div
                key={addr.id}
                className="rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card text-xs"
              >
                <div className="flex items-center gap-2 font-bold text-[#174D35]">
                  <MapPin className="h-4 w-4" />
                  <span>{addr.label}</span>
                </div>
                <p className="mt-1.5 text-[#1C2922] font-medium">
                  {addr.streetLine}, {addr.area}
                </p>
                <p className="mt-0.5 text-[#78837B]">{addr.landmark}</p>
                <p className="mt-1 text-[#404943] tabular-nums">Phone: {addr.phone}</p>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Return Request Modal */}
      {returnOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2922]/50 p-4">
          <form
            onSubmit={handleReturnSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#1C2922]">Request Return / Refund</h3>
            <p className="text-xs text-[#78837B]">
              1 day for perishables (vegetables, fish, dairy), 7 days for unopened packaged groceries.
            </p>
            <textarea
              rows={3}
              required
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Describe the item and issue..."
              className="w-full rounded-lg border border-[#C0C9C1] p-3 text-sm focus:border-[#174D35] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnOrderId(null)}
                className="min-h-[40px] rounded-lg border border-[#C0C9C1] px-4 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-[#174D35] px-5 text-xs font-semibold text-white"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
