export type Locale = 'en' | 'bn';

export type UnitType = 'fixed' | 'variable_weight';

export type SlotType = 'standard' | 'express';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'packing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'partially_refunded'
  | 'refunded';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card';

export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';

export type AdminRole = 'owner' | 'manager' | 'packer' | 'support';

export interface Zone {
  id: string;
  cityEn: string;
  cityBn: string;
  nameEn: string;
  nameBn: string;
  areas: string[];
  warehouseId: string;
  warehouseName: string;
  feeUnderThresholdPoisha: number;
  feeAtOrAbovePoisha: number;
  orderThresholdPoisha: number;
  freeDeliveryThresholdPoisha: number;
  expressExtraPoisha: number;
  minOrderPoisha: number;
  codLimitNewAccountPoisha: number;
  etaExpressLabel: string;
  etaStandardLabel: string;
}

export interface DeliverySlot {
  id: string;
  zoneId: string;
  labelEn: string;
  labelBn: string;
  windowText: string;
  dateLabel: string;
  type: SlotType;
  capacity: number;
  booked: number;
  cutoffNote: string;
}

export interface Category {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  imageUrl: string;
  iconKey: string;
  sortOrder: number;
  returnWindowDays: number;
  isPerishable: boolean;
}

export interface ProductVariant {
  id: string;
  productId: string;
  unitLabelEn: string;
  unitLabelBn: string;
  approxGrams?: number;
  sku: string;
  barcode: string;
}

export interface ZoneVariantPricing {
  variantId: string;
  zoneId: string;
  pricePoisha: number;
  compareAtPoisha: number | null;
  onHand: number;
  reserved: number;
}

export interface Review {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  isSampleData: boolean;
  createdAt: string;
}

export interface ProductImageVariants {
  card: string;
  detail: string;
  thumbnail: string;
}

export interface Product {
  id: string;
  slug: string;
  categoryId: string;
  brand: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  originEn: string;
  originBn: string;
  storageEn: string;
  storageBn: string;
  unitType: UnitType;
  status: 'active' | 'draft';
  imageUrl: string;
  images: string[];
  imageVariants?: ProductImageVariants;
  illustrationKey: string;
  aliases: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isFreshArrival: boolean;
  ratingAvg: number;
  reviewCount: number;
  variants: ProductVariant[];
  pricingByZone: ZoneVariantPricing[];
}

export interface CartItemInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface QuotedCartItem {
  productId: string;
  variantId: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  unitLabelEn: string;
  unitLabelBn: string;
  unitType: UnitType;
  approxGrams?: number;
  illustrationKey: string;
  imageUrl: string;
  quantity: number;
  unitPricePoisha: number;
  compareAtPoisha: number | null;
  lineTotalPoisha: number;
  lineSavingsPoisha: number;
  availableStock: number;
  inStock: boolean;
  isPerishable: boolean;
  returnWindowDays: number;
}

export interface CartQuote {
  zoneId: string;
  items: QuotedCartItem[];
  subtotalPoisha: number;
  productSavingsPoisha: number;
  couponCode: string | null;
  couponDiscountPoisha: number;
  couponMessage: string | null;
  deliveryFeePoisha: number;
  expressFeePoisha: number;
  grandTotalPoisha: number;
  amountToFreeDeliveryPoisha: number;
  minOrderMet: boolean;
  minOrderPoisha: number;
  allInStock: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  titleEn: string;
  titleBn: string;
  type: 'fixed' | 'percent';
  value: number;
  maxDiscountPoisha: number | null;
  minOrderPoisha: number;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  expiresAt: string;
}

export interface Address {
  id: string;
  label: string;
  zoneId: string;
  area: string;
  streetLine: string;
  landmark: string;
  phone: string;
  instructions: string;
  isDefault: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  phoneVerified: boolean;
  orderCount: number;
  addresses: Address[];
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  slug: string;
  imageUrl: string;
  nameEn: string;
  nameBn: string;
  unitLabelEn: string;
  unitLabelBn: string;
  unitType: UnitType;
  orderedQuantity: number;
  approxGrams: number | null;
  finalPackedGrams: number | null;
  unitPricePoisha: number;
  compareAtPoisha: number | null;
  lineTotalPoisha: number;
  finalLineTotalPoisha: number;
  isPerishable: boolean;
  returnWindowDays: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  actor: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  zoneId: string;
  zoneName: string;
  addressSnapshot: {
    area: string;
    streetLine: string;
    landmark: string;
    phone: string;
    instructions: string;
  };
  slotSnapshot: {
    id: string;
    labelEn: string;
    windowText: string;
    dateLabel: string;
    type: SlotType;
  };
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  gatewayRef: string | null;
  items: OrderItem[];
  subtotalPoisha: number;
  productSavingsPoisha: number;
  couponCode: string | null;
  couponDiscountPoisha: number;
  deliveryFeePoisha: number;
  expressFeePoisha: number;
  grandTotalPoisha: number;
  finalTotalPoisha: number;
  weightAdjustmentPoisha: number;
  timeline: OrderStatusEvent[];
  returnRequested?: {
    reason: string;
    requestedAt: string;
    status: 'pending' | 'approved';
  };
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  provider: PaymentMethod;
  status: PaymentStatus;
  amountPoisha: number;
  gatewayRef: string;
  rawPayload: Record<string, unknown>;
  verifiedAt: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorRole: AdminRole | 'system' | 'customer';
  actorName: string;
  action: string;
  entityType: 'order' | 'inventory' | 'price' | 'coupon' | 'payment' | 'product';
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface VisibilityIssue {
  productId: string;
  productName: string;
  issue: string;
}
