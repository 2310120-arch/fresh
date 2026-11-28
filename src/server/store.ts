import crypto from 'crypto';
import type {
  AdminRole,
  AuditLogEntry,
  CartItemInput,
  CartQuote,
  Category,
  Coupon,
  Customer,
  DeliverySlot,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  Product,
  QuotedCartItem,
  Review,
  SlotType,
  VisibilityIssue,
  Zone,
} from '../shared/types';
import {
  SEED_AUDIT_LOGS,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_CUSTOMERS,
  SEED_ORDERS,
  SEED_PAYMENTS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SLOTS,
  SEED_ZONES,
} from './seedData';

interface OtpChallenge {
  phone: string;
  code: string;
  expiresAtMs: number;
  attempts: number;
}

export interface PaymentProvider {
  createSession(order: Order): { gatewayRef: string; redirectUrl: string; status: 'pending' | 'authorized' };
  verifyCallback(payload: { gatewayRef: string; outcome: 'success' | 'failed'; signature?: string }): {
    verified: boolean;
    status: 'paid' | 'failed';
    rawPayload: Record<string, unknown>;
  };
}

class CashOnDeliveryProvider implements PaymentProvider {
  createSession(order: Order) {
    return {
      gatewayRef: `COD-${order.orderNumber}`,
      redirectUrl: `/orders/${order.id}`,
      status: 'pending' as const,
    };
  }
  verifyCallback(payload: { gatewayRef: string; outcome: 'success' | 'failed' }) {
    return {
      verified: true,
      status: payload.outcome === 'success' ? ('paid' as const) : ('failed' as const),
      rawPayload: { provider: 'cod', collectedOnDelivery: payload.outcome === 'success', ...payload },
    };
  }
}

class SSLCommerzSandboxProvider implements PaymentProvider {
  createSession(order: Order) {
    const gatewayRef = `SSLCZ-${order.orderNumber}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    return {
      gatewayRef,
      redirectUrl: `/orders/${order.id}?gatewayRef=${gatewayRef}`,
      status: 'authorized' as const,
    };
  }
  verifyCallback(payload: { gatewayRef: string; outcome: 'success' | 'failed'; signature?: string }) {
    const verified = Boolean(payload.gatewayRef && payload.gatewayRef.startsWith('SSLCZ-'));
    return {
      verified,
      status: verified && payload.outcome === 'success' ? ('paid' as const) : ('failed' as const),
      rawPayload: {
        provider: 'sslcommerz_sandbox',
        val_id: `VAL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        verified_server_side: verified,
        ...payload,
      },
    };
  }
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['packing', 'cancelled'],
  packing: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: ['partially_refunded', 'refunded'],
  cancelled: [],
  partially_refunded: ['refunded'],
  refunded: [],
};

class FreshBasketStore {
  private zones: Zone[] = structuredClone(SEED_ZONES);
  private slots: DeliverySlot[] = structuredClone(SEED_SLOTS);
  private categories: Category[] = structuredClone(SEED_CATEGORIES);
  private products: Product[] = structuredClone(SEED_PRODUCTS);
  private coupons: Coupon[] = structuredClone(SEED_COUPONS);
  private reviews: Review[] = structuredClone(SEED_REVIEWS);
  private customers: Customer[] = structuredClone(SEED_CUSTOMERS);
  private orders: Order[] = structuredClone(SEED_ORDERS);
  private payments: PaymentRecord[] = structuredClone(SEED_PAYMENTS);
  private auditLogs: AuditLogEntry[] = structuredClone(SEED_AUDIT_LOGS);
  private otpChallenges = new Map<string, OtpChallenge>();
  private sessions = new Map<string, string>();

  private codProvider = new CashOnDeliveryProvider();
  private sslProvider = new SSLCommerzSandboxProvider();

  constructor() {
    this.sessions.set('demo-session-token', 'cust-demo-1');
  }

  getZones(): Zone[] {
    return this.zones;
  }

  getZoneById(zoneId: string): Zone {
    return this.zones.find((z) => z.id === zoneId) ?? this.zones[0];
  }

  getSlotsByZone(zoneId: string): DeliverySlot[] {
    return this.slots.filter((s) => s.zoneId === zoneId);
  }

  getCategories(): Category[] {
    return [...this.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  private hasValidImage(product: Product): boolean {
    return Boolean(product.imageUrl && product.imageUrl.trim().length > 0 && product.images.length > 0);
  }

  private getZonePricingForVariant(product: Product, variantId: string, zoneId: string) {
    return product.pricingByZone.find((p) => p.variantId === variantId && p.zoneId === zoneId) ?? null;
  }

  getVisibilityIssues(): VisibilityIssue[] {
    const issues: VisibilityIssue[] = [];
    for (const product of this.products) {
      if (!this.hasValidImage(product)) {
        issues.push({
          productId: product.id,
          productName: product.nameEn,
          issue: 'Missing product photo',
        });
      }
      for (const zone of this.zones) {
        const hasZonePrice = product.variants.some((v) => {
          const zp = this.getZonePricingForVariant(product, v.id, zone.id);
          return zp && zp.pricePoisha > 0;
        });
        if (!hasZonePrice) {
          issues.push({
            productId: product.id,
            productName: product.nameEn,
            issue: `Missing price in zone ${zone.nameEn}`,
          });
        }
      }
    }
    return issues;
  }

  /**
   * Enforces Rule 10 (Product Visibility Rule):
   * Only returns active products that have BOTH a real photo AND a valid price in the shopper's zone.
   */
  getProducts(params: {
    zoneId?: string;
    category?: string;
    q?: string;
    brand?: string;
    inStockOnly?: boolean;
    discountOnly?: boolean;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    sort?: string;
  }) {
    const zone = this.getZoneById(params.zoneId ?? this.zones[0].id);
    const q = (params.q ?? '').trim().toLowerCase();

    const mapped = this.products
      .filter((product) => product.status === 'active' && this.hasValidImage(product))
      .map((product) => {
        const enrichedVariants = product.variants
          .map((variant) => {
            const zp = this.getZonePricingForVariant(product, variant.id, zone.id);
            if (!zp || zp.pricePoisha <= 0) return null;
            const available = Math.max(0, zp.onHand - zp.reserved);
            return {
              ...variant,
              pricePoisha: zp.pricePoisha,
              compareAtPoisha: zp.compareAtPoisha,
              availableStock: available,
            };
          })
          .filter((v): v is NonNullable<typeof v> => v !== null);

        if (enrichedVariants.length === 0) return null;

        const primary = enrichedVariants[0];
        const totalStock = enrichedVariants.reduce((sum, v) => sum + v.availableStock, 0);
        const hasDiscount = enrichedVariants.some(
          (v) => v.compareAtPoisha && v.compareAtPoisha > v.pricePoisha
        );

        return {
          ...product,
          imageVariants: product.imageVariants ?? {
            card: product.imageUrl,
            detail: product.imageUrl,
            thumbnail: product.imageUrl,
          },
          variants: enrichedVariants,
          primaryPricePoisha: primary.pricePoisha,
          primaryCompareAtPoisha: primary.compareAtPoisha,
          inStockInZone: totalStock > 0,
          hasDiscount,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const filtered = mapped.filter((p) => {
      if (params.category) {
        const cat = this.categories.find((c) => c.slug === params.category || c.id === params.category);
        if (cat && p.categoryId !== cat.id) return false;
      }
      if (params.brand && p.brand !== params.brand) return false;
      if (params.inStockOnly && !p.inStockInZone) return false;
      if (params.discountOnly && !p.hasDiscount) return false;
      if (params.minRating && p.ratingAvg < params.minRating) return false;
      if (params.minPrice !== undefined && p.primaryPricePoisha < params.minPrice) return false;
      if (params.maxPrice !== undefined && p.primaryPricePoisha > params.maxPrice) return false;
      if (q) {
        const haystack = [p.nameEn, p.nameBn, p.brand, p.descriptionEn, ...p.aliases].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    switch (params.sort) {
      case 'price_asc':
        filtered.sort((a, b) => a.primaryPricePoisha - b.primaryPricePoisha);
        break;
      case 'price_desc':
        filtered.sort((a, b) => b.primaryPricePoisha - a.primaryPricePoisha);
        break;
      case 'newest':
        filtered.sort((a, b) => Number(b.isFreshArrival) - Number(a.isFreshArrival));
        break;
      case 'best_selling':
        filtered.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.reviewCount - a.reviewCount);
        break;
      default:
        filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.ratingAvg - a.ratingAvg);
    }

    return filtered;
  }

  getProductBySlug(slug: string, zoneId?: string) {
    const all = this.getProducts({ zoneId });
    const product = all.find((p) => p.slug === slug);
    if (!product) return null;
    const reviews = this.reviews.filter((r) => r.productId === product.id);
    const category = this.categories.find((c) => c.id === product.categoryId)!;
    const related = all.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);
    return { product, category, reviews, related };
  }

  suggestSearch(q: string, zoneId?: string) {
    const query = q.trim().toLowerCase();
    if (query.length < 2) return [];
    const results = this.getProducts({ zoneId, q: query }).slice(0, 6);
    return results.map((p) => ({
      id: p.id,
      slug: p.slug,
      nameEn: p.nameEn,
      nameBn: p.nameBn,
      pricePoisha: p.primaryPricePoisha,
      compareAtPoisha: p.primaryCompareAtPoisha,
      unitLabelEn: p.variants[0]?.unitLabelEn ?? '',
      unitLabelBn: p.variants[0]?.unitLabelBn ?? '',
      inStockInZone: p.inStockInZone,
      illustrationKey: p.illustrationKey,
      imageUrl: p.imageVariants?.thumbnail ?? p.imageUrl,
    }));
  }

  validateCoupon(code: string | null | undefined, subtotalPoisha: number): {
    coupon: Coupon | null;
    discountPoisha: number;
    message: string | null;
  } {
    if (!code || !code.trim()) {
      return { coupon: null, discountPoisha: 0, message: null };
    }
    const normalized = code.trim().toUpperCase();
    const coupon = this.coupons.find((c) => c.code === normalized);
    if (!coupon || !coupon.isActive) {
      return { coupon: null, discountPoisha: 0, message: `Coupon "${normalized}" is invalid or inactive.` };
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return { coupon: null, discountPoisha: 0, message: `Coupon "${normalized}" has reached its usage limit.` };
    }
    if (subtotalPoisha < coupon.minOrderPoisha) {
      return {
        coupon: null,
        discountPoisha: 0,
        message: `Add ৳${Math.ceil((coupon.minOrderPoisha - subtotalPoisha) / 100)} more to use ${normalized}.`,
      };
    }
    let discountPoisha =
      coupon.type === 'fixed' ? coupon.value : Math.round((subtotalPoisha * coupon.value) / 100);
    if (coupon.maxDiscountPoisha !== null) {
      discountPoisha = Math.min(discountPoisha, coupon.maxDiscountPoisha);
    }
    return { coupon, discountPoisha, message: `Applied ${coupon.code}: ${coupon.titleEn}` };
  }

  quoteCart(params: {
    zoneId: string;
    items: CartItemInput[];
    couponCode?: string | null;
    slotType?: SlotType;
  }): CartQuote {
    const zone = this.getZoneById(params.zoneId);
    const quotedItems: QuotedCartItem[] = [];

    for (const input of params.items) {
      if (input.quantity <= 0) continue;
      const product = this.products.find((p) => p.id === input.productId);
      if (!product || product.status !== 'active' || !this.hasValidImage(product)) continue;
      const variant = product.variants.find((v) => v.id === input.variantId);
      if (!variant) continue;
      const category = this.categories.find((c) => c.id === product.categoryId)!;
      const zp = this.getZonePricingForVariant(product, variant.id, zone.id);
      if (!zp || zp.pricePoisha <= 0) continue;

      const availableStock = Math.max(0, zp.onHand - zp.reserved);
      const lineTotalPoisha = zp.pricePoisha * input.quantity;
      const lineSavingsPoisha =
        zp.compareAtPoisha && zp.compareAtPoisha > zp.pricePoisha
          ? (zp.compareAtPoisha - zp.pricePoisha) * input.quantity
          : 0;

      quotedItems.push({
        productId: product.id,
        variantId: variant.id,
        slug: product.slug,
        nameEn: product.nameEn,
        nameBn: product.nameBn,
        unitLabelEn: variant.unitLabelEn,
        unitLabelBn: variant.unitLabelBn,
        unitType: product.unitType,
        approxGrams: variant.approxGrams,
        illustrationKey: product.illustrationKey,
        imageUrl: product.imageVariants?.thumbnail ?? product.imageUrl,
        quantity: input.quantity,
        unitPricePoisha: zp.pricePoisha,
        compareAtPoisha: zp.compareAtPoisha,
        lineTotalPoisha,
        lineSavingsPoisha,
        availableStock,
        inStock: availableStock >= input.quantity,
        isPerishable: category.isPerishable,
        returnWindowDays: category.returnWindowDays,
      });
    }

    const subtotalPoisha = quotedItems.reduce((sum, i) => sum + i.lineTotalPoisha, 0);
    const productSavingsPoisha = quotedItems.reduce((sum, i) => sum + i.lineSavingsPoisha, 0);

    const couponResult = this.validateCoupon(params.couponCode, subtotalPoisha);
    const couponDiscountPoisha = couponResult.discountPoisha;
    const netMerchandisePoisha = Math.max(0, subtotalPoisha - couponDiscountPoisha);

    let deliveryFeePoisha = 0;
    if (quotedItems.length > 0) {
      if (netMerchandisePoisha >= zone.freeDeliveryThresholdPoisha) {
        deliveryFeePoisha = 0;
      } else if (netMerchandisePoisha >= zone.orderThresholdPoisha) {
        deliveryFeePoisha = zone.feeAtOrAbovePoisha;
      } else {
        deliveryFeePoisha = zone.feeUnderThresholdPoisha;
      }
    }

    const expressFeePoisha = quotedItems.length > 0 && params.slotType === 'express' ? zone.expressExtraPoisha : 0;
    const grandTotalPoisha = netMerchandisePoisha + deliveryFeePoisha + expressFeePoisha;
    const amountToFreeDeliveryPoisha = Math.max(0, zone.freeDeliveryThresholdPoisha - netMerchandisePoisha);

    return {
      zoneId: zone.id,
      items: quotedItems,
      subtotalPoisha,
      productSavingsPoisha,
      couponCode: couponResult.coupon?.code ?? null,
      couponDiscountPoisha,
      couponMessage: couponResult.message,
      deliveryFeePoisha,
      expressFeePoisha,
      grandTotalPoisha,
      amountToFreeDeliveryPoisha,
      minOrderMet: subtotalPoisha >= zone.minOrderPoisha,
      minOrderPoisha: zone.minOrderPoisha,
      allInStock: quotedItems.every((i) => i.inStock),
    };
  }

  requestOtp(rawPhone: string): { phone: string; devOtpPreview: string; expiresInSeconds: number } {
    const phone = rawPhone.replace(/\s+/g, '');
    const code = '4829';
    this.otpChallenges.set(phone, {
      phone,
      code,
      expiresAtMs: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });
    return { phone, devOtpPreview: code, expiresInSeconds: 300 };
  }

  verifyOtp(rawPhone: string, code: string, name?: string): { token: string; customer: Customer } {
    const phone = rawPhone.replace(/\s+/g, '');
    const challenge = this.otpChallenges.get(phone);
    if (!challenge || challenge.expiresAtMs < Date.now()) {
      throw new Error('OTP expired or not requested. Please request a fresh code.');
    }
    challenge.attempts += 1;
    if (challenge.code !== code.trim()) {
      throw new Error('Invalid OTP code. Please try again.');
    }
    this.otpChallenges.delete(phone);

    let customer = this.customers.find((c) => c.phone === phone);
    if (!customer) {
      customer = {
        id: `cust-${crypto.randomBytes(4).toString('hex')}`,
        name: name?.trim() || 'FreshBasket Shopper',
        phone,
        email: '',
        phoneVerified: true,
        orderCount: 0,
        addresses: [],
      };
      this.customers.push(customer);
    } else {
      customer.phoneVerified = true;
      if (name && name.trim()) customer.name = name.trim();
    }

    const token = `sess-${crypto.randomBytes(12).toString('hex')}`;
    this.sessions.set(token, customer.id);
    return { token, customer };
  }

  getCustomerByToken(token?: string | null): Customer | null {
    if (!token) return null;
    const customerId = this.sessions.get(token);
    if (!customerId) return null;
    return this.customers.find((c) => c.id === customerId) ?? null;
  }

  getDemoCustomer(): Customer {
    return this.customers[0];
  }

  createOrder(params: {
    idempotencyKey: string;
    customerId?: string | null;
    zoneId: string;
    slotId: string;
    paymentMethod: PaymentMethod;
    couponCode?: string | null;
    address: {
      name: string;
      phone: string;
      area: string;
      streetLine: string;
      landmark: string;
      instructions: string;
    };
    items: CartItemInput[];
  }): { order: Order; paymentSession: { gatewayRef: string; redirectUrl: string } } {
    const existing = this.orders.find((o) => o.idempotencyKey === params.idempotencyKey);
    if (existing) {
      const payment = this.payments.find((p) => p.orderId === existing.id);
      return {
        order: existing,
        paymentSession: {
          gatewayRef: payment?.gatewayRef ?? `COD-${existing.orderNumber}`,
          redirectUrl: `/orders/${existing.id}`,
        },
      };
    }

    if (!params.items.length) {
      throw new Error('Your basket is empty.');
    }

    const zone = this.getZoneById(params.zoneId);
    const slot = this.slots.find((s) => s.id === params.slotId && s.zoneId === zone.id);
    if (!slot) {
      throw new Error('Selected delivery slot is not available for this zone.');
    }
    if (slot.booked >= slot.capacity) {
      throw new Error('Selected delivery slot is full. Please choose another window.');
    }

    const quote = this.quoteCart({
      zoneId: zone.id,
      items: params.items,
      couponCode: params.couponCode,
      slotType: slot.type,
    });

    if (!quote.minOrderMet) {
      throw new Error(`Minimum order for ${zone.nameEn} is ৳${Math.round(zone.minOrderPoisha / 100)}.`);
    }
    if (!quote.allInStock) {
      throw new Error('One or more items no longer have sufficient stock in your selected zone.');
    }

    const customer = params.customerId
      ? this.customers.find((c) => c.id === params.customerId) ?? null
      : null;

    if (params.paymentMethod === 'cod' && customer && customer.orderCount === 0) {
      if (quote.grandTotalPoisha > zone.codLimitNewAccountPoisha) {
        throw new Error(
          `Cash on Delivery for new accounts is capped at ৳${Math.round(zone.codLimitNewAccountPoisha / 100)}. Please pay via bKash, Nagad, or Card.`
        );
      }
    }

    for (const item of quote.items) {
      const product = this.products.find((p) => p.id === item.productId)!;
      const zp = product.pricingByZone.find((z) => z.variantId === item.variantId && z.zoneId === zone.id)!;
      zp.onHand = Math.max(0, zp.onHand - item.quantity);
    }
    slot.booked += 1;

    if (quote.couponCode) {
      const coupon = this.coupons.find((c) => c.code === quote.couponCode);
      if (coupon) coupon.usedCount += 1;
    }

    const now = new Date().toISOString();
    const orderNumber = `FB-2026-${1043 + this.orders.length}`;
    const orderId = `ord-${crypto.randomBytes(5).toString('hex')}`;

    const orderItems: OrderItem[] = quote.items.map((item, idx) => ({
      id: `oi-${orderId}-${idx}`,
      productId: item.productId,
      variantId: item.variantId,
      slug: item.slug,
      imageUrl: item.imageUrl,
      nameEn: item.nameEn,
      nameBn: item.nameBn,
      unitLabelEn: item.unitLabelEn,
      unitLabelBn: item.unitLabelBn,
      unitType: item.unitType,
      orderedQuantity: item.quantity,
      approxGrams: item.approxGrams ?? null,
      finalPackedGrams: null,
      unitPricePoisha: item.unitPricePoisha,
      compareAtPoisha: item.compareAtPoisha,
      lineTotalPoisha: item.lineTotalPoisha,
      finalLineTotalPoisha: item.lineTotalPoisha,
      isPerishable: item.isPerishable,
      returnWindowDays: item.returnWindowDays,
    }));

    const order: Order = {
      id: orderId,
      orderNumber,
      idempotencyKey: params.idempotencyKey,
      customerId: customer?.id ?? 'guest',
      customerName: params.address.name,
      customerPhone: params.address.phone,
      zoneId: zone.id,
      zoneName: zone.nameEn,
      addressSnapshot: {
        area: params.address.area,
        streetLine: params.address.streetLine,
        landmark: params.address.landmark,
        phone: params.address.phone,
        instructions: params.address.instructions,
      },
      slotSnapshot: {
        id: slot.id,
        labelEn: slot.labelEn,
        windowText: slot.windowText,
        dateLabel: slot.dateLabel,
        type: slot.type,
      },
      status: params.paymentMethod === 'cod' ? 'confirmed' : 'placed',
      paymentMethod: params.paymentMethod,
      paymentStatus: 'pending',
      gatewayRef: null,
      items: orderItems,
      subtotalPoisha: quote.subtotalPoisha,
      productSavingsPoisha: quote.productSavingsPoisha,
      couponCode: quote.couponCode,
      couponDiscountPoisha: quote.couponDiscountPoisha,
      deliveryFeePoisha: quote.deliveryFeePoisha,
      expressFeePoisha: quote.expressFeePoisha,
      grandTotalPoisha: quote.grandTotalPoisha,
      finalTotalPoisha: quote.grandTotalPoisha,
      weightAdjustmentPoisha: 0,
      timeline: [
        {
          status: 'placed',
          timestamp: now,
          actor: params.address.name,
          note: `Order created (${params.paymentMethod.toUpperCase()})`,
        },
        ...(params.paymentMethod === 'cod'
          ? [
              {
                status: 'confirmed' as const,
                timestamp: now,
                actor: 'System',
                note: `Cash on Delivery verified · Stock reserved at ${zone.warehouseName}`,
              },
            ]
          : []),
      ],
      createdAt: now,
    };

    const provider = params.paymentMethod === 'cod' ? this.codProvider : this.sslProvider;
    const session = provider.createSession(order);
    order.gatewayRef = session.gatewayRef;

    this.orders.unshift(order);
    this.payments.unshift({
      id: `pay-${crypto.randomBytes(4).toString('hex')}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: params.paymentMethod,
      status: session.status,
      amountPoisha: order.grandTotalPoisha,
      gatewayRef: session.gatewayRef,
      rawPayload: { initiatedAt: now, method: params.paymentMethod },
      verifiedAt: null,
      createdAt: now,
    });

    if (customer) {
      customer.orderCount += 1;
    }

    this.logAudit('customer', params.address.name, 'ORDER_CREATED', 'order', order.orderNumber, `Created order ${order.orderNumber} (${params.paymentMethod})`);
    return { order, paymentSession: { gatewayRef: session.gatewayRef, redirectUrl: session.redirectUrl } };
  }

  verifyPaymentCallback(orderId: string, outcome: 'success' | 'failed'): Order {
    const order = this.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) throw new Error('Order not found');
    const payment = this.payments.find((p) => p.orderId === order.id);
    const provider = order.paymentMethod === 'cod' ? this.codProvider : this.sslProvider;
    const result = provider.verifyCallback({
      gatewayRef: order.gatewayRef ?? '',
      outcome,
    });

    const now = new Date().toISOString();
    if (payment) {
      payment.status = result.status;
      payment.rawPayload = result.rawPayload;
      payment.verifiedAt = now;
    }

    if (result.verified && result.status === 'paid') {
      order.paymentStatus = 'paid';
      if (order.status === 'placed') {
        order.status = 'confirmed';
        order.timeline.push({
          status: 'confirmed',
          timestamp: now,
          actor: 'Payment Gateway',
          note: `Server-verified ${order.paymentMethod.toUpperCase()} callback (${order.gatewayRef})`,
        });
      }
      this.logAudit('system', 'Gateway Webhook', 'PAYMENT_VERIFIED', 'payment', order.orderNumber, `Verified payment ${order.gatewayRef}`);
    } else {
      order.paymentStatus = 'failed';
      if (order.status === 'placed') {
        this.transitionOrderStatus(order.id, 'cancelled', 'system', 'Payment Gateway', 'Payment failed — stock released');
      }
    }
    return order;
  }

  getOrders(): Order[] {
    return this.orders;
  }

  getOrderById(id: string): Order | null {
    return this.orders.find((o) => o.id === id || o.orderNumber === id) ?? null;
  }

  transitionOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    actorRole: AdminRole | 'system' | 'customer',
    actorName: string,
    note?: string
  ): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Order not found');
    if (order.status === nextStatus) return order;

    const allowed = VALID_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw new Error(`Cannot transition order from "${order.status}" to "${nextStatus}".`);
    }

    if (nextStatus === 'cancelled') {
      for (const item of order.items) {
        const product = this.products.find((p) => p.id === item.productId);
        const zp = product?.pricingByZone.find((z) => z.variantId === item.variantId && z.zoneId === order.zoneId);
        if (zp) zp.onHand += item.orderedQuantity;
      }
      const slot = this.slots.find((s) => s.id === order.slotSnapshot.id);
      if (slot && slot.booked > 0) slot.booked -= 1;
    }

    if (nextStatus === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      const payment = this.payments.find((p) => p.orderId === order.id);
      if (payment) {
        payment.status = 'paid';
        payment.verifiedAt = new Date().toISOString();
      }
    }

    order.status = nextStatus;
    order.timeline.push({
      status: nextStatus,
      timestamp: new Date().toISOString(),
      actor: actorName,
      note: note || `Status updated to ${nextStatus.replace(/_/g, ' ')}`,
    });

    this.logAudit(actorRole, actorName, `ORDER_${nextStatus.toUpperCase()}`, 'order', order.orderNumber, note || `Moved to ${nextStatus}`);
    return order;
  }

  updatePackedWeights(
    orderId: string,
    adjustments: Array<{ itemId: string; finalPackedGrams: number }>,
    actorName: string
  ): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Order not found');

    let newItemsTotal = 0;
    for (const item of order.items) {
      const adj = adjustments.find((a) => a.itemId === item.id);
      if (adj && item.unitType === 'variable_weight' && item.approxGrams && adj.finalPackedGrams > 0) {
        item.finalPackedGrams = Math.round(adj.finalPackedGrams);
        const ratio = item.finalPackedGrams / item.approxGrams;
        item.finalLineTotalPoisha = Math.round(item.unitPricePoisha * ratio) * item.orderedQuantity;
      }
      newItemsTotal += item.finalLineTotalPoisha;
    }

    const netMerch = Math.max(0, newItemsTotal - order.couponDiscountPoisha);
    order.finalTotalPoisha = netMerch + order.deliveryFeePoisha + order.expressFeePoisha;
    order.weightAdjustmentPoisha = order.finalTotalPoisha - order.grandTotalPoisha;

    if (order.status === 'confirmed') {
      this.transitionOrderStatus(order.id, 'packing', 'packer', actorName, 'Weighed and packed variable-weight items');
    } else {
      order.timeline.push({
        status: order.status,
        timestamp: new Date().toISOString(),
        actor: actorName,
        note: `Updated final packed weights (adjustment: ${order.weightAdjustmentPoisha >= 0 ? '+' : ''}৳${(order.weightAdjustmentPoisha / 100).toFixed(0)})`,
      });
    }

    this.logAudit('packer', actorName, 'ORDER_WEIGHT_ADJUSTED', 'order', order.orderNumber, `Final packed total recalculated to ৳${Math.round(order.finalTotalPoisha / 100)}`);
    return order;
  }

  requestReturn(orderId: string, reason: string): Order {
    const order = this.getOrderById(orderId);
    if (!order) throw new Error('Order not found');
    order.returnRequested = {
      reason,
      requestedAt: new Date().toISOString(),
      status: 'pending',
    };
    this.logAudit('customer', order.customerName, 'RETURN_REQUESTED', 'order', order.orderNumber, reason);
    return order;
  }

  addReview(slug: string, customerName: string, rating: number, comment: string): Review {
    const product = this.products.find((p) => p.slug === slug);
    if (!product) throw new Error('Product not found');
    const review: Review = {
      id: `rev-${crypto.randomBytes(4).toString('hex')}`,
      productId: product.id,
      customerName: customerName.trim() || 'Verified Shopper',
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim(),
      verifiedPurchase: true,
      isSampleData: false,
      createdAt: new Date().toISOString(),
    };
    this.reviews.unshift(review);
    const prodReviews = this.reviews.filter((r) => r.productId === product.id);
    product.reviewCount = prodReviews.length;
    product.ratingAvg = Number(
      (prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length).toFixed(1)
    );
    return review;
  }

  updateInventoryAndPrice(
    variantId: string,
    zoneId: string,
    updates: { onHand?: number; pricePoisha?: number },
    actorName: string
  ) {
    for (const product of this.products) {
      const zp = product.pricingByZone.find((z) => z.variantId === variantId && z.zoneId === zoneId);
      if (zp) {
        if (updates.onHand !== undefined) zp.onHand = Math.max(0, Math.round(updates.onHand));
        if (updates.pricePoisha !== undefined && updates.pricePoisha > 0) {
          zp.pricePoisha = Math.round(updates.pricePoisha);
        }
        this.logAudit(
          'manager',
          actorName,
          'INVENTORY_PRICE_UPDATED',
          'inventory',
          variantId,
          `Updated ${product.nameEn} (${zoneId}): stock=${zp.onHand}, price=৳${Math.round(zp.pricePoisha / 100)}`
        );
        return zp;
      }
    }
    throw new Error('Variant not found for zone');
  }

  /**
   * Enforces Rule 10: A product cannot be published without at least one image and one valid price.
   */
  updateProductStatus(productId: string, status: 'active' | 'draft', actorName: string): Product {
    const product = this.products.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');

    if (status === 'active') {
      if (!this.hasValidImage(product)) {
        throw new Error('Cannot publish product without at least one valid product photo.');
      }
      const hasPrice = product.pricingByZone.some((zp) => zp.pricePoisha > 0);
      if (!hasPrice) {
        throw new Error('Cannot publish product without at least one valid zone price.');
      }
    }

    product.status = status;
    this.logAudit('manager', actorName, 'PRODUCT_STATUS_CHANGED', 'product', product.slug, `${product.nameEn} set to ${status}`);
    return product;
  }

  getCoupons(): Coupon[] {
    return this.coupons;
  }

  toggleCoupon(couponId: string, actorName: string): Coupon {
    const coupon = this.coupons.find((c) => c.id === couponId);
    if (!coupon) throw new Error('Coupon not found');
    coupon.isActive = !coupon.isActive;
    this.logAudit('manager', actorName, 'COUPON_TOGGLED', 'coupon', coupon.code, `${coupon.code} set to ${coupon.isActive ? 'Active' : 'Paused'}`);
    return coupon;
  }

  createCoupon(input: {
    code: string;
    titleEn: string;
    type: 'fixed' | 'percent';
    value: number;
    minOrderPoisha: number;
    actorName: string;
  }): Coupon {
    const code = input.code.trim().toUpperCase();
    if (this.coupons.some((c) => c.code === code)) {
      throw new Error('Coupon code already exists');
    }
    const coupon: Coupon = {
      id: `cpn-${crypto.randomBytes(4).toString('hex')}`,
      code,
      titleEn: input.titleEn,
      titleBn: input.titleEn,
      type: input.type,
      value: input.value,
      maxDiscountPoisha: input.type === 'fixed' ? input.value : 20000,
      minOrderPoisha: input.minOrderPoisha,
      usageLimit: 500,
      usedCount: 0,
      isActive: true,
      expiresAt: '2027-12-31T23:59:59Z',
    };
    this.coupons.unshift(coupon);
    this.logAudit('manager', input.actorName, 'COUPON_CREATED', 'coupon', coupon.code, coupon.titleEn);
    return coupon;
  }

  getAdminOverview() {
    return {
      orders: this.orders,
      payments: this.payments,
      coupons: this.coupons,
      slots: this.slots,
      auditLogs: this.auditLogs,
      zones: this.zones,
      products: this.products,
      visibilityIssues: this.getVisibilityIssues(),
    };
  }

  private logAudit(
    actorRole: AdminRole | 'system' | 'customer',
    actorName: string,
    action: string,
    entityType: AuditLogEntry['entityType'],
    entityId: string,
    summary: string
  ) {
    this.auditLogs.unshift({
      id: `aud-${crypto.randomBytes(4).toString('hex')}`,
      actorRole,
      actorName,
      action,
      entityType,
      entityId,
      summary,
      createdAt: new Date().toISOString(),
    });
    if (this.auditLogs.length > 100) this.auditLogs.pop();
  }
}

export const store = new FreshBasketStore();
