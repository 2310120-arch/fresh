import React from 'react';
import { Heart, Minus, Plus, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../../shared/money';
import type { ProductImageVariants } from '../../shared/types';
import { ProductVisual } from './ProductVisual';

export interface StorefrontProduct {
  id: string;
  slug: string;
  categoryId: string;
  brand: string;
  nameEn: string;
  nameBn: string;
  unitType: 'fixed' | 'variable_weight';
  imageUrl: string;
  images?: string[];
  imageVariants?: ProductImageVariants;
  illustrationKey: string;
  ratingAvg: number;
  reviewCount: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isFreshArrival?: boolean;
  primaryPricePoisha: number;
  primaryCompareAtPoisha: number | null;
  inStockInZone: boolean;
  variants: Array<{
    id: string;
    unitLabelEn: string;
    unitLabelBn: string;
    pricePoisha: number;
    compareAtPoisha: number | null;
    availableStock: number;
  }>;
}

export function ProductCard({
  product,
  eager = false,
}: {
  product: StorefrontProduct;
  eager?: boolean;
}) {
  const { locale, cartItems, addToCart, updateCartQty, wishlist, toggleWishlist, navigate } = useApp();
  const copy = t(locale);

  const primaryVariant = product.variants[0];
  const pricePoisha = primaryVariant?.pricePoisha ?? product.primaryPricePoisha;
  const compareAtPoisha = primaryVariant?.compareAtPoisha ?? product.primaryCompareAtPoisha;
  const discountPct = calculateDiscountPercent(pricePoisha, compareAtPoisha);
  const inStock = (primaryVariant?.availableStock ?? 0) > 0;

  const cartEntry = cartItems.find(
    (item) => item.productId === product.id && item.variantId === primaryVariant?.id
  );
  const qty = cartEntry?.quantity ?? 0;
  const isSaved = wishlist.includes(product.id);

  const displayName = locale === 'bn' ? product.nameBn : product.nameEn;
  const unitLabel = locale === 'bn' ? primaryVariant?.unitLabelBn : primaryVariant?.unitLabelEn;
  const cardImage = product.imageVariants?.card ?? product.imageUrl;

  return (
    <article className="group relative flex h-full flex-col rounded-xl bg-white border border-[#174D35]/10 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover overflow-hidden">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block h-full w-full text-left focus-visible:outline-none"
          aria-label={displayName}
        >
          <ProductVisual
            imageUrl={cardImage}
            illustrationKey={product.illustrationKey}
            alt={displayName}
            eager={eager}
            className="h-full w-full"
          />
        </button>

        {/* Single subtle tag max per card */}
        {!inStock ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#1C2922]/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            {copy.outOfStock}
          </span>
        ) : discountPct > 0 ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#F4B942] px-2.5 py-1 text-[11px] font-bold text-[#1C2922] tabular-nums">
            {discountPct}% OFF
          </span>
        ) : product.unitType === 'variable_weight' ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#EAF3E9] px-2.5 py-1 text-[11px] font-semibold text-[#174D35]">
            {copy.approxWeightBadge}
          </span>
        ) : null}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isSaved ? `Remove ${displayName} from wishlist` : `Save ${displayName} to wishlist`}
          className={`absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
            isSaved
              ? 'border-[#174D35]/20 bg-[#EAF3E9] text-[#174D35]'
              : 'border-[#174D35]/10 bg-white/90 text-[#78837B] hover:text-[#174D35]'
          }`}
        >
          <Heart className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#78837B]">
          <span className="truncate">{product.brand}</span>
          <span className="inline-flex items-center gap-1 shrink-0 tabular-nums">
            <Star className="h-3.5 w-3.5 text-[#F4B942]" fill="currentColor" />
            {product.ratingAvg.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="mt-1.5 min-h-[2.6rem] text-left font-display text-[15px] sm:text-base font-semibold leading-snug text-[#1C2922] line-clamp-2 hover:text-[#174D35] transition-colors"
        >
          {displayName}
        </button>

        <p className="mt-1 text-xs text-[#78837B] truncate">{unitLabel}</p>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex flex-col min-w-0">
            <span className="font-display text-base sm:text-lg font-bold text-[#174D35] tabular-nums leading-tight">
              {formatBDT(pricePoisha, locale)}
            </span>
            {compareAtPoisha && compareAtPoisha > pricePoisha ? (
              <span className="text-xs text-[#78837B] line-through tabular-nums">
                {formatBDT(compareAtPoisha, locale)}
              </span>
            ) : (
              <span className="text-[11px] text-transparent select-none" aria-hidden="true">
                -
              </span>
            )}
          </div>

          {!inStock ? (
            <button
              type="button"
              disabled
              className="min-h-[40px] rounded-full border border-[#C0C9C1] px-3 text-xs font-medium text-[#78837B] cursor-not-allowed whitespace-nowrap shrink-0"
            >
              {locale === 'bn' ? 'স্টক নেই' : 'Unavailable'}
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => primaryVariant && addToCart(product.id, primaryVariant.id, 1, displayName)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#EAF3E9] px-3.5 py-2 text-xs font-semibold text-[#174D35] transition-colors hover:bg-[#174D35] hover:text-white whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{copy.addToCart}</span>
            </button>
          ) : (
            <div className="inline-flex min-h-[40px] items-center rounded-full bg-[#174D35] text-white px-1 shrink-0">
              <button
                type="button"
                onClick={() => primaryVariant && updateCartQty(product.id, primaryVariant.id, qty - 1)}
                aria-label={`Decrease ${displayName} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#003521] transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[22px] text-center text-xs font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => primaryVariant && updateCartQty(product.id, primaryVariant.id, qty + 1)}
                disabled={qty >= (primaryVariant?.availableStock ?? 99)}
                aria-label={`Increase ${displayName} quantity`}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#003521] transition-colors disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
