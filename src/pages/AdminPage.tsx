import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Package,
  Scale,
  Tag,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBDT } from '../shared/money';
import type {
  AdminRole,
  AuditLogEntry,
  Coupon,
  DeliverySlot,
  Order,
  OrderStatus,
  PaymentRecord,
  Product,
  VisibilityIssue,
  Zone,
} from '../shared/types';
import { ProductVisual } from '../components/ui/ProductVisual';

interface AdminOverview {
  orders: Order[];
  payments: PaymentRecord[];
  coupons: Coupon[];
  slots: DeliverySlot[];
  auditLogs: AuditLogEntry[];
  zones: Zone[];
  products: Product[];
  visibilityIssues?: VisibilityIssue[];
}

export function AdminPage() {
  const { locale, pushToast } = useApp();
  const [role, setRole] = useState<AdminRole>('owner');
  const [tab, setTab] = useState<'orders' | 'inventory' | 'coupons' | 'audit'>('orders');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedZoneInv, setSelectedZoneInv] = useState<string>('zone-dhaka-north');

  // Weight adjustment modal state
  const [packingOrder, setPackingOrder] = useState<Order | null>(null);
  const [weightInputs, setWeightInputs] = useState<Record<string, number>>({});

  // New coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponAmount, setNewCouponAmount] = useState('50');

  const loadOverview = () => {
    fetch('/api/v1/admin/overview')
      .then((r) => r.json())
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/v1/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          actorRole: role,
          actorName: `${role.toUpperCase()} Operator`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      pushToast(`Order ${json.order.orderNumber} updated to ${nextStatus}`, 'success');
      loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const openPackingStation = (order: Order) => {
    setPackingOrder(order);
    const initial: Record<string, number> = {};
    for (const item of order.items) {
      if (item.unitType === 'variable_weight') {
        initial[item.id] = item.finalPackedGrams ?? item.approxGrams ?? 1000;
      }
    }
    setWeightInputs(initial);
  };

  const submitPackedWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packingOrder) return;
    try {
      const adjustments = Object.entries(weightInputs).map(([itemId, grams]) => ({
        itemId,
        finalPackedGrams: Number(grams),
      }));
      const res = await fetch(`/api/v1/admin/orders/${packingOrder.id}/pack`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adjustments, actorName: `${role.toUpperCase()} Packer` }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      pushToast(`Final weights saved for ${json.order.orderNumber}`, 'success');
      setPackingOrder(null);
      loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Packing save failed', 'error');
    }
  };

  const handleInventorySave = async (variantId: string, onHand: number, priceTaka: number) => {
    try {
      const res = await fetch(`/api/v1/admin/inventory/${variantId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zoneId: selectedZoneInv,
          onHand,
          pricePoisha: Math.round(priceTaka * 100),
          actorName: `${role.toUpperCase()} Lead`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      pushToast('Stock & zone price updated', 'success');
      loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleProductStatusToggle = async (productId: string, nextStatus: 'active' | 'draft') => {
    try {
      const res = await fetch(`/api/v1/admin/products/${productId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          actorName: `${role.toUpperCase()} Manager`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      pushToast(`${json.product.nameEn} set to ${nextStatus}`, 'success');
      loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const handleToggleCoupon = async (couponId: string) => {
    const res = await fetch(`/api/v1/admin/coupons/${couponId}/toggle`, { method: 'PATCH' });
    if (res.ok) {
      pushToast('Coupon status updated', 'info');
      loadOverview();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/v1/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCouponCode,
          titleEn: newCouponTitle,
          type: 'fixed',
          value: Math.round(Number(newCouponAmount) * 100),
          minOrderPoisha: 50000,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNewCouponCode('');
      setNewCouponTitle('');
      pushToast(`Coupon ${json.coupon.code} created`, 'success');
      loadOverview();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create coupon', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-10">
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const filteredOrders =
    statusFilter === 'all' ? data.orders : data.orders.filter((o) => o.status === statusFilter);

  const totalRevenuePoisha = data.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.finalTotalPoisha, 0);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 space-y-6">
      {/* Header & Role Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-[#366A24]">FreshBasket Warehouse & Ops</p>
          <h1 className="font-display text-2xl font-bold text-[#1C2922]">
            Store Operations Console
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#78837B]">Active Role:</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="h-10 rounded-lg border border-[#174D35]/20 bg-[#EAF3E9] px-3 text-xs font-bold text-[#174D35]"
          >
            <option value="owner">Store Owner</option>
            <option value="manager">Zone Manager</option>
            <option value="packer">Warehouse Packer</option>
            <option value="support">Customer Support</option>
          </select>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card">
          <p className="text-xs text-[#78837B]">Active Orders</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1C2922] tabular-nums">
            {data.orders.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card">
          <p className="text-xs text-[#78837B]">Gross Merchandise Value</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#174D35] tabular-nums">
            {formatBDT(totalRevenuePoisha, locale)}
          </p>
        </div>
        <div className="rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card">
          <p className="text-xs text-[#78837B]">Active Delivery Zones</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1C2922] tabular-nums">
            {data.zones.length} Hubs
          </p>
        </div>
        <div className="rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card">
          <p className="text-xs text-[#78837B]">Active Coupons</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1C2922] tabular-nums">
            {data.coupons.filter((c) => c.isActive).length}
          </p>
        </div>
      </div>

      {/* Product Visibility Guard Banner */}
      {data.visibilityIssues && data.visibilityIssues.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-[#BA1A1A]/30 bg-[#FFDAD6] p-4 text-xs text-[#93000A]"
        >
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Catalog Visibility Alert ({data.visibilityIssues.length} issue
              {data.visibilityIssues.length > 1 ? 's' : ''}): Products missing a photo or zone price are hidden from shoppers.
            </span>
          </div>
          <ul className="mt-2 list-disc pl-5 space-y-0.5">
            {data.visibilityIssues.slice(0, 6).map((iss, idx) => (
              <li key={`${iss.productId}-${idx}`}>
                <span className="font-semibold">{iss.productName}</span>: {iss.issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#174D35]/10 pb-3">
        {[
          { id: 'orders' as const, label: 'Orders & Packing Bench', icon: Package },
          { id: 'inventory' as const, label: 'Zone Stock & Pricing', icon: Scale },
          { id: 'coupons' as const, label: 'Coupons & Slots', icon: Tag },
          { id: 'audit' as const, label: 'Audit & Reconciliation', icon: ClipboardList },
        ].map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#174D35] text-white'
                  : 'bg-white text-[#404943] border border-[#174D35]/15 hover:bg-[#EAF3E9]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tItem.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS & PACKING BENCH */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'placed', 'confirmed', 'packing', 'out_for_delivery', 'delivered'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                  statusFilter === st
                    ? 'bg-[#174D35] text-white'
                    : 'bg-white border border-[#174D35]/15 text-[#404943]'
                }`}
              >
                {st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredOrders.map((ord) => {
              const hasVariableWeight = ord.items.some((i) => i.unitType === 'variable_weight');
              return (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#174D35]/10 bg-white p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-display text-base font-bold text-[#174D35]">
                          {ord.orderNumber}
                        </span>
                        <span className="rounded-full bg-[#EAF3E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#174D35] capitalize">
                          {ord.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs text-[#78837B] uppercase">
                          {ord.paymentMethod} ({ord.paymentStatus})
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#404943]">
                        {ord.customerName} ({ord.customerPhone}) · {ord.addressSnapshot.area} ·{' '}
                        {ord.slotSnapshot.labelEn}
                      </p>
                      <p className="mt-1 text-xs text-[#78837B]">
                        {ord.items.map((i) => `${i.nameEn} ×${i.orderedQuantity}`).join(', ')}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-display text-lg font-bold text-[#174D35] tabular-nums">
                        {formatBDT(ord.finalTotalPoisha, locale)}
                      </p>
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        {hasVariableWeight && ['confirmed', 'packing'].includes(ord.status) && (
                          <button
                            type="button"
                            onClick={() => openPackingStation(ord)}
                            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#F4B942] px-3 text-xs font-bold text-[#1C2922]"
                          >
                            <Scale className="h-3.5 w-3.5" />
                            <span>Weigh & Pack</span>
                          </button>
                        )}
                        {ord.status === 'placed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord.id, 'confirmed')}
                            className="min-h-[36px] rounded-lg bg-[#174D35] px-3 text-xs font-semibold text-white"
                          >
                            Confirm
                          </button>
                        )}
                        {ord.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord.id, 'packing')}
                            className="min-h-[36px] rounded-lg bg-[#174D35] px-3 text-xs font-semibold text-white"
                          >
                            Start Packing
                          </button>
                        )}
                        {ord.status === 'packing' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord.id, 'out_for_delivery')}
                            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#174D35] px-3 text-xs font-semibold text-white"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            <span>Dispatch Rider</span>
                          </button>
                        )}
                        {ord.status === 'out_for_delivery' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(ord.id, 'delivered')}
                            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#366A24] px-3 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Delivered</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY & ZONE PRICING */}
      {tab === 'inventory' && (
        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">
              Warehouse Stock & Zone Price Matrix
            </h2>
            <select
              value={selectedZoneInv}
              onChange={(e) => setSelectedZoneInv(e.target.value)}
              className="h-10 rounded-lg border border-[#C0C9C1] px-3 text-xs font-semibold"
            >
              {data.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nameEn} ({z.warehouseName})
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#174D35]/10 text-[#78837B]">
                <tr>
                  <th className="py-2.5 pr-4">Photo</th>
                  <th className="py-2.5 pr-4">Product & Pack</th>
                  <th className="py-2.5 pr-4">SKU</th>
                  <th className="py-2.5 pr-4">Price (৳)</th>
                  <th className="py-2.5 pr-4">Stock On Hand</th>
                  <th className="py-2.5 pr-4">Visibility</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#174D35]/10">
                {data.products.map((prod) =>
                  prod.variants.slice(0, 1).map((variant) => {
                    const zp = prod.pricingByZone.find(
                      (z) => z.variantId === variant.id && z.zoneId === selectedZoneInv
                    );
                    if (!zp) return null;
                    return (
                      <InventoryRow
                        key={variant.id}
                        imageUrl={prod.imageUrl}
                        illustrationKey={prod.illustrationKey}
                        name={`${prod.nameEn} (${variant.unitLabelEn})`}
                        sku={variant.sku}
                        status={prod.status}
                        initialPriceTaka={Math.round(zp.pricePoisha / 100)}
                        initialStock={zp.onHand}
                        onToggleStatus={() =>
                          handleProductStatusToggle(
                            prod.id,
                            prod.status === 'active' ? 'draft' : 'active'
                          )
                        }
                        onSave={(stock, price) => handleInventorySave(variant.id, stock, price)}
                      />
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COUPONS & SLOTS */}
      {tab === 'coupons' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-7 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">Active & Scheduled Coupons</h2>
            <div className="space-y-2.5">
              {data.coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-[#174D35]/10 bg-[#F7F8F2] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-[#174D35]">{c.code}</p>
                    <p className="text-[#404943]">
                      {c.titleEn} · Used {c.usedCount}/{c.usageLimit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(c.id)}
                    className={`min-h-[34px] rounded-lg px-3 font-semibold ${
                      c.isActive ? 'bg-[#174D35] text-white' : 'bg-[#C0C9C1] text-[#1C2922]'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateCoupon} className="border-t border-[#174D35]/10 pt-4 space-y-3">
              <h3 className="text-sm font-bold text-[#1C2922]">Create Fixed BDT Coupon</h3>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                  placeholder="Code (e.g. EID100)"
                  className="h-10 rounded-lg border border-[#C0C9C1] px-3 text-xs uppercase"
                />
                <input
                  type="text"
                  required
                  value={newCouponTitle}
                  onChange={(e) => setNewCouponTitle(e.target.value)}
                  placeholder="Description"
                  className="h-10 rounded-lg border border-[#C0C9C1] px-3 text-xs"
                />
                <input
                  type="number"
                  required
                  min={10}
                  value={newCouponAmount}
                  onChange={(e) => setNewCouponAmount(e.target.value)}
                  placeholder="Amount (৳)"
                  className="h-10 rounded-lg border border-[#C0C9C1] px-3 text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-[#174D35] px-5 text-xs font-semibold text-white"
              >
                Create Coupon
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">Delivery Slot Capacity</h2>
            <div className="space-y-2 text-xs">
              {data.slots.map((s) => (
                <div key={s.id} className="flex justify-between rounded-lg bg-[#F7F8F2] px-3 py-2.5">
                  <div>
                    <p className="font-semibold text-[#1C2922]">{s.labelEn}</p>
                    <p className="text-[#78837B]">{s.zoneId}</p>
                  </div>
                  <span className="font-bold text-[#174D35] tabular-nums">
                    {s.booked}/{s.capacity} booked
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOG & PAYMENT RECONCILIATION */}
      {tab === 'audit' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">Audit Trail</h2>
            <ul className="space-y-2 text-xs">
              {data.auditLogs.map((log) => (
                <li key={log.id} className="rounded-lg bg-[#F7F8F2] p-3">
                  <div className="flex justify-between font-semibold text-[#174D35]">
                    <span>
                      {log.action} · {log.entityId}
                    </span>
                    <span className="text-[#78837B]">{log.actorName}</span>
                  </div>
                  <p className="mt-1 text-[#404943]">{log.summary}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 shadow-card lg:col-span-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#1C2922]">Payment Reconciliation</h2>
            <ul className="space-y-2 text-xs">
              {data.payments.map((pay) => (
                <li key={pay.id} className="flex justify-between rounded-lg bg-[#F7F8F2] p-3">
                  <div>
                    <p className="font-semibold text-[#1C2922]">
                      {pay.orderNumber} · {pay.provider.toUpperCase()}
                    </p>
                    <p className="text-[#78837B] font-mono">{pay.gatewayRef}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#174D35] tabular-nums">
                      {formatBDT(pay.amountPoisha, locale)}
                    </p>
                    <p className="capitalize text-[#366A24]">{pay.status}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Variable-Weight Packing Modal */}
      {packingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2922]/50 p-4">
          <form
            onSubmit={submitPackedWeights}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#1C2922]">
              Packing Station · {packingOrder.orderNumber}
            </h3>
            <p className="text-xs text-[#78837B]">
              Enter exact digital scale weight in grams for variable-weight fish/meat items. The customer’s payable total adjusts automatically.
            </p>

            <div className="space-y-3">
              {packingOrder.items
                .filter((i) => i.unitType === 'variable_weight')
                .map((item) => (
                  <div key={item.id} className="rounded-xl bg-[#F7F8F2] p-3.5">
                    <p className="text-sm font-semibold text-[#1C2922]">{item.nameEn}</p>
                    <p className="text-xs text-[#78837B]">
                      Ordered approx: {item.approxGrams} g ({formatBDT(item.unitPricePoisha, locale)})
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <label className="text-xs font-semibold text-[#174D35]">Final Grams:</label>
                      <input
                        type="number"
                        required
                        min={100}
                        max={10000}
                        value={weightInputs[item.id] ?? item.approxGrams ?? 1000}
                        onChange={(e) =>
                          setWeightInputs((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                        }
                        className="h-9 w-32 rounded-lg border border-[#C0C9C1] bg-white px-3 text-sm font-bold tabular-nums"
                      />
                      <span className="text-xs text-[#78837B]">g</span>
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPackingOrder(null)}
                className="min-h-[42px] rounded-lg border border-[#C0C9C1] px-4 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#174D35] px-5 text-xs font-semibold text-white"
              >
                Save Weights & Start Packing
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function InventoryRow({
  imageUrl,
  illustrationKey,
  name,
  sku,
  status,
  initialPriceTaka,
  initialStock,
  onToggleStatus,
  onSave,
}: {
  imageUrl: string;
  illustrationKey: string;
  name: string;
  sku: string;
  status: 'active' | 'draft';
  initialPriceTaka: number;
  initialStock: number;
  onToggleStatus: () => void;
  onSave: (stock: number, price: number) => void;
}) {
  const [price, setPrice] = useState(initialPriceTaka);
  const [stock, setStock] = useState(initialStock);

  useEffect(() => {
    setPrice(initialPriceTaka);
    setStock(initialStock);
  }, [initialPriceTaka, initialStock]);

  return (
    <tr>
      <td className="py-2.5 pr-4">
        <ProductVisual
          imageUrl={imageUrl}
          illustrationKey={illustrationKey}
          alt={name}
          compact
          className="h-10 w-12 rounded-lg"
        />
      </td>
      <td className="py-2.5 pr-4 font-semibold text-[#1C2922]">{name}</td>
      <td className="py-2.5 pr-4 font-mono text-[#78837B]">{sku}</td>
      <td className="py-2.5 pr-4">
        <input
          type="number"
          min={1}
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="h-8 w-20 rounded border border-[#C0C9C1] px-2 tabular-nums"
        />
      </td>
      <td className="py-2.5 pr-4">
        <input
          type="number"
          min={0}
          value={stock}
          onChange={(e) => setStock(Number(e.target.value))}
          className="h-8 w-20 rounded border border-[#C0C9C1] px-2 tabular-nums"
        />
      </td>
      <td className="py-2.5 pr-4">
        <button
          type="button"
          onClick={onToggleStatus}
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
            status === 'active'
              ? 'bg-[#EAF3E9] text-[#174D35]'
              : 'bg-[#F7F8F2] text-[#78837B] border border-[#C0C9C1]'
          }`}
        >
          {status}
        </button>
      </td>
      <td className="py-2.5">
        <button
          type="button"
          onClick={() => onSave(stock, price)}
          className="rounded-md bg-[#EAF3E9] px-3 py-1.5 font-semibold text-[#174D35] hover:bg-[#174D35] hover:text-white"
        >
          Save
        </button>
      </td>
    </tr>
  );
}
