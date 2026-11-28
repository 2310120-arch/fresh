import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  Scale,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../shared/money';
import type { Category, Review } from '../shared/types';
import { ProductCard, type StorefrontProduct } from '../components/ui/ProductCard';
import { ProductVisual } from '../components/ui/ProductVisual';

interface ProductDetailResponse {
  product: StorefrontProduct & {
    descriptionEn: string;
    descriptionBn: string;
    originEn: string;
    originBn: string;
    storageEn: string;
    storageBn: string;
  };
  category: Category;
  reviews: Review[];
  related: StorefrontProduct[];
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    locale,
    selectedZone,
    addToCart,
    wishlist,
    toggleWishlist,
    navigate,
    recordRecentlyViewed,
    recentlyViewed,
    customer,
    pushToast,
  } = useApp();

  const copy = t(locale);
  const [data, setData] = useState<ProductDetailResponse | null>(null);
  const [recentProducts, setRecentProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'reviews'>('details');
  const [zoomed, setZoomed] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setLoading(true);
    setActiveImageIndex(0);
    setZoomed(false);
    fetch(`/api/v1/products/${encodeURIComponent(slug)}?zoneId=${selectedZone?.id ?? ''}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res: ProductDetailResponse | null) => {
        setData(res);
        if (res?.product?.variants?.[0]) {
          setSelectedVariantId(res.product.variants[0].id);
        }
        if (res?.product) {
          recordRecentlyViewed(res.product.slug);
        }
      })
      .finally(() => setLoading(false));
  }, [slug, selectedZone?.id, recordRecentlyViewed]);

  useEffect(() => {
    const otherSlugs = recentlyViewed.filter((s) => s !== slug).slice(0, 4);
    if (otherSlugs.length === 0) {
      setRecentProducts([]);
      return;
    }
    fetch(`/api/v1/products?zoneId=${selectedZone?.id ?? ''}`)
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((res) => {
        const all: StorefrontProduct[] = res.products ?? [];
        const ordered = otherSlugs
          .map((s) => all.find((p) => p.slug === s))
          .filter((p): p is StorefrontProduct => Boolean(p));
        setRecentProducts(ordered);
      })
      .catch(() => {});
  }, [recentlyViewed, slug, selectedZone?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-6" />
          <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-6" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1C2922]">Product not found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-4 min-h-[44px] rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white"
        >
          {copy.browseShop}
        </button>
      </div>
    );
  }

  const { product, category, reviews, related } = data;
  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const pricePoisha = activeVariant?.pricePoisha ?? product.primaryPricePoisha;
  const compareAtPoisha = activeVariant?.compareAtPoisha ?? product.primaryCompareAtPoisha;
  const discountPct = calculateDiscountPercent(pricePoisha, compareAtPoisha);
  const inStock = (activeVariant?.availableStock ?? 0) > 0;
  const isSaved = wishlist.includes(product.id);
  const displayName = locale === 'bn' ? product.nameBn : product.nameEn;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/v1/products/${product.slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customer?.name ?? 'Verified Shopper',
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData((prev) =>
        prev
          ? {
              ...prev,
              reviews: [json.review, ...prev.reviews],
            }
          : prev
      );
      setReviewComment('');
      pushToast('Thank you! Your review has been published.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-7 pb-24 sm:px-6 lg:px-10 lg:pb-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#78837B]">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#174D35]">
          {copy.navHome}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => navigate(`/shop?category=${category.slug}`)}
          className="hover:text-[#174D35]"
        >
          {locale === 'bn' ? category.nameBn : category.nameEn}
        </button>
        <span>/</span>
        <span className="font-semibold text-[#1C2922]">{displayName}</span>
      </nav>

      {/* Main Split: Sticky Gallery + Contiguous Purchase Module */}
      <div className="mt-5 grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6 lg:sticky lg:top-32 space-y-3">
          {(() => {
            const galleryImages =
              product.images && product.images.length > 0
                ? product.images
                : [product.imageVariants?.detail ?? product.imageUrl];
            const activeImg = galleryImages[activeImageIndex] ?? galleryImages[0];
            return (
              <>
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label="Toggle product image zoom"
                  className="group relative block w-full overflow-hidden rounded-2xl border border-[#174D35]/10 bg-white shadow-card"
                >
                  <div className={`aspect-[4/3] w-full transition-transform duration-300 ${zoomed ? 'scale-125' : ''}`}>
                    <ProductVisual
                      imageUrl={activeImg}
                      illustrationKey={product.illustrationKey}
                      alt={displayName}
                      eager
                      className="h-full w-full"
                    />
                  </div>
                  <span className="absolute bottom-3 right-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#1C2922] border border-[#174D35]/10">
                    {zoomed ? 'Click to reset zoom' : 'Click to zoom'}
                  </span>
                </button>

                {galleryImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-2.5">
                    {galleryImages.map((imgUrl, idx) => (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveImageIndex(idx);
                          setZoomed(false);
                        }}
                        aria-label={`View image ${idx + 1} of ${displayName}`}
                        className={`overflow-hidden rounded-xl border-2 transition-all ${
                          idx === activeImageIndex
                            ? 'border-[#174D35] shadow-sm'
                            : 'border-[#174D35]/15 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <ProductVisual
                          imageUrl={imgUrl}
                          illustrationKey={product.illustrationKey}
                          alt={`${displayName} view ${idx + 1}`}
                          compact
                          eager
                          className="aspect-[4/3] w-full"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-8 shadow-card lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#78837B]">
            <span className="font-semibold text-[#174D35]">
              {locale === 'bn' ? category.nameBn : category.nameEn}
            </span>
            <span>·</span>
            <span>{product.brand}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#1C2922] tabular-nums">
              <Star className="h-3.5 w-3.5 text-[#F4B942]" fill="currentColor" />
              {product.ratingAvg.toFixed(1)} ({reviews.length} reviews)
            </span>
          </div>

          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
            {displayName}
          </h1>

          {/* Price Block */}
          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl font-bold text-[#174D35] tabular-nums">
              {formatBDT(pricePoisha, locale)}
            </span>
            {compareAtPoisha && compareAtPoisha > pricePoisha && (
              <>
                <span className="text-base text-[#78837B] line-through tabular-nums">
                  {formatBDT(compareAtPoisha, locale)}
                </span>
                <span className="rounded-full bg-[#F4B942] px-2.5 py-0.5 text-xs font-bold text-[#1C2922] tabular-nums">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          {/* Zone Stock Status */}
          <div className="mt-3 flex items-center gap-2 text-xs font-medium">
            {inStock ? (
              <span className="inline-flex items-center gap-1.5 text-[#366A24]">
                <CheckCircle2 className="h-4 w-4" />
                {locale === 'bn'
                  ? `${selectedZone?.nameBn} জোনে স্টকে আছে (${activeVariant.availableStock}টি বাকি)`
                  : `In stock in ${selectedZone?.nameEn} (${activeVariant.availableStock} units available)`}
              </span>
            ) : (
              <span className="text-[#BA1A1A] font-semibold">
                {locale === 'bn' ? 'বর্তমানে নির্বাচিত জোনে স্টক নেই' : 'Currently out of stock in selected zone'}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#404943]">
            {locale === 'bn' ? product.descriptionBn : product.descriptionEn}
          </p>

          {/* Variable-Weight Notice */}
          {product.unitType === 'variable_weight' && (
            <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#EAF3E9] p-3.5 text-xs text-[#174D35]">
              <Scale className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {locale === 'bn'
                  ? 'পরিবর্তনশীল ওজনের পণ্য: আপনি আনুমানিক ওজনের জন্য অর্ডার করছেন। প্যাকিংয়ের সময় সঠিক ওজন অনুযায়ী চূড়ান্ত বিল সমন্বয় করা হবে।'
                  : 'Variable-weight item: You are ordering an approximate weight. At packing, we weigh the exact cut and settle any difference on delivery or refund.'}
              </p>
            </div>
          )}

          {/* Variant Selector */}
          <div className="mt-6">
            <label className="block text-xs font-semibold text-[#1C2922] mb-2">
              {locale === 'bn' ? 'প্যাক বা ওজন বেছে নিন' : 'Select Pack / Weight'}
            </label>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => {
                const selected = v.id === activeVariant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`min-h-[42px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-[#174D35] bg-[#174D35] text-white'
                        : 'border-[#C0C9C1] bg-white text-[#1C2922] hover:border-[#174D35]'
                    }`}
                  >
                    <span>{locale === 'bn' ? v.unitLabelBn : v.unitLabelEn}</span>
                    <span className="ml-2 opacity-90 tabular-nums">
                      {formatBDT(v.pricePoisha, locale)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Add to Cart + Wishlist */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex min-h-[46px] items-center rounded-lg border border-[#C0C9C1] bg-[#F7F8F2] px-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[32px] text-center text-sm font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(activeVariant.availableStock || 10, q + 1))}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => addToCart(product.id, activeVariant.id, qty, displayName)}
              className="min-h-[46px] flex-1 rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white hover:bg-[#003521] disabled:bg-[#C0C9C1] disabled:cursor-not-allowed transition-colors"
            >
              {inStock
                ? `${locale === 'bn' ? 'ঝুড়িতে যোগ করুন' : 'Add to Basket'} · ${formatBDT(
                    pricePoisha * qty,
                    locale
                  )}`
                : copy.outOfStock}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`flex h-[46px] w-[46px] items-center justify-center rounded-lg border transition-colors ${
                isSaved
                  ? 'border-[#174D35] bg-[#EAF3E9] text-[#174D35]'
                  : 'border-[#C0C9C1] bg-white text-[#78837B] hover:text-[#174D35]'
              }`}
            >
              <Heart className="h-5 w-5" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Delivery & Return Summary */}
          <div className="mt-6 grid gap-3 border-t border-[#174D35]/10 pt-5 sm:grid-cols-2 text-xs text-[#404943]">
            <div className="flex items-start gap-2.5">
              <Truck className="h-4 w-4 text-[#174D35] shrink-0 mt-0.5" />
              <span>
                {selectedZone
                  ? `${selectedZone.etaExpressLabel} Express or 2h Standard slot in ${selectedZone.nameEn}`
                  : 'Express & scheduled slots'}
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#174D35] shrink-0 mt-0.5" />
              <span>
                {category.isPerishable
                  ? '24-hour perishable freshness replacement guarantee'
                  : '7-day unopened packaged goods return policy'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Info & Reviews Tabs */}
      <div className="mt-10 rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-8 shadow-card">
        <div className="flex gap-6 border-b border-[#174D35]/10">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`pb-3 text-sm font-semibold transition-colors ${
              activeTab === 'details'
                ? 'border-b-2 border-[#174D35] text-[#174D35]'
                : 'text-[#78837B] hover:text-[#1C2922]'
            }`}
          >
            {locale === 'bn' ? 'পণ্য ও সংরক্ষণ তথ্য' : 'Origin, Storage & Returns'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 text-sm font-semibold transition-colors ${
              activeTab === 'reviews'
                ? 'border-b-2 border-[#174D35] text-[#174D35]'
                : 'text-[#78837B] hover:text-[#1C2922]'
            }`}
          >
            {locale === 'bn' ? `গ্রাহক মতামত (${reviews.length})` : `Customer Reviews (${reviews.length})`}
          </button>
        </div>

        {activeTab === 'details' ? (
          <div className="mt-5 grid gap-6 md:grid-cols-3 text-sm">
            <div>
              <h3 className="font-semibold text-[#1C2922]">
                {locale === 'bn' ? 'উৎপত্তিস্থল' : 'Sourcing Origin'}
              </h3>
              <p className="mt-1 text-[#404943]">
                {locale === 'bn' ? product.originBn : product.originEn}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#1C2922]">
                {locale === 'bn' ? 'সংরক্ষণ নির্দেশিকা' : 'Storage Guide'}
              </h3>
              <p className="mt-1 text-[#404943]">
                {locale === 'bn' ? product.storageBn : product.storageEn}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#1C2922]">
                {locale === 'bn' ? 'রিটার্ন নীতি' : 'Return Policy'}
              </h3>
              <p className="mt-1 text-[#404943]">
                {category.isPerishable
                  ? 'Perishable item: report quality issues within 24 hours for instant replacement or refund.'
                  : 'Packaged staple: eligible for return within 7 days if unopened.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#78837B]">No reviews yet. Be the first to review this item.</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-[#174D35]/10 bg-[#F7F8F2] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1C2922]">
                        {rev.customerName}{' '}
                        {rev.verifiedPurchase && (
                          <span className="ml-1 text-[#366A24]">· Verified Purchase</span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#F4B942] tabular-nums">
                        {'★'.repeat(rev.rating)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#404943]">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="rounded-xl border border-[#174D35]/10 bg-[#F7F8F2] p-5 lg:col-span-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#1C2922]">Write a Review</h3>
              <div>
                <label className="block text-xs font-semibold text-[#404943] mb-1">Rating</label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-10 w-full rounded-lg border border-[#C0C9C1] bg-white px-3 text-sm"
                >
                  <option value={5}>5 Stars — Excellent Freshness</option>
                  <option value={4}>4 Stars — Good Quality</option>
                  <option value={3}>3 Stars — Average</option>
                  <option value={2}>2 Stars — Below Expectations</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#404943] mb-1">Comment</label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share freshness, packaging, or delivery experience..."
                  className="w-full rounded-lg border border-[#C0C9C1] bg-white p-3 text-sm focus:border-[#174D35] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="min-h-[42px] w-full rounded-lg bg-[#174D35] text-sm font-semibold text-white hover:bg-[#003521] disabled:opacity-50"
              >
                {submittingReview ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-[#1C2922]">
            {locale === 'bn' ? 'একই ধরনের আরও পণ্য' : 'More in this Aisle'}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-[#1C2922]">
            {locale === 'bn' ? 'সম্প্রতি দেখা পণ্য' : 'Recently Viewed'}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {recentProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Add-to-Cart Bar (Compact, < 15% Viewport Height) */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-3 border-t border-[#174D35]/15 bg-white px-4 py-2.5 shadow-sticky lg:hidden">
        <div>
          <p className="text-xs text-[#78837B] truncate max-w-[140px]">{displayName}</p>
          <p className="font-display text-base font-bold text-[#174D35] tabular-nums">
            {formatBDT(pricePoisha * qty, locale)}
          </p>
        </div>
        <button
          type="button"
          disabled={!inStock}
          onClick={() => addToCart(product.id, activeVariant.id, qty, displayName)}
          className="min-h-[44px] rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white disabled:bg-[#C0C9C1]"
        >
          {inStock ? (locale === 'bn' ? 'ঝুড়িতে যোগ' : 'Add to Basket') : copy.outOfStock}
        </button>
      </div>
    </div>
  );
}
