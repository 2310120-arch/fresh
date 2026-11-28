import React, { useEffect, useMemo, useState } from 'react';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { formatBDT } from '../shared/money';
import { ProductCard, type StorefrontProduct } from '../components/ui/ProductCard';

export function ShopPage() {
  const { locale, categories, selectedZone, route, navigate } = useApp();
  const copy = t(locale);

  const searchParams = useMemo(() => new URLSearchParams(route.split('?')[1] ?? ''), [route]);

  const activeCategory = searchParams.get('category') ?? '';
  const activeQuery = searchParams.get('q') ?? '';
  const activeBrand = searchParams.get('brand') ?? '';
  const activeSort = searchParams.get('sort') ?? 'recommended';
  const activeInStock = searchParams.get('inStockOnly') === 'true';
  const activeDiscount = searchParams.get('discountOnly') === 'true';
  const activeMaxPrice = searchParams.get('maxPrice') ?? '';
  const activeMinRating = searchParams.get('minRating') ?? '';

  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(route.split('?')[1] ?? '');
    if (!value) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    navigate(qs ? `/shop?${qs}` : '/shop');
  };

  const resetAllFilters = () => {
    navigate('/shop');
  };

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (selectedZone?.id) qs.set('zoneId', selectedZone.id);
    if (activeCategory) qs.set('category', activeCategory);
    if (activeQuery) qs.set('q', activeQuery);
    if (activeBrand) qs.set('brand', activeBrand);
    if (activeSort) qs.set('sort', activeSort);
    if (activeInStock) qs.set('inStockOnly', 'true');
    if (activeDiscount) qs.set('discountOnly', 'true');
    if (activeMaxPrice) qs.set('maxPrice', activeMaxPrice);
    if (activeMinRating) qs.set('minRating', activeMinRating);

    fetch(`/api/v1/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setProducts(data.products ?? []);
        setVisibleCount(12);
      })
      .finally(() => setLoading(false));
  }, [
    selectedZone?.id,
    activeCategory,
    activeQuery,
    activeBrand,
    activeSort,
    activeInStock,
    activeDiscount,
    activeMaxPrice,
    activeMinRating,
  ]);

  const allBrands = [
    'Shyamol Bangla Farms',
    'Chandpur Catch',
    'Rajshahi Orchard Co.',
    'Sirajganj Dairy',
    'Northern Harvest',
    'Pabna Millhouse',
    'Shodesh Pasture',
    'Sylhet Leaf Co.',
  ];

  const activeFiltersList: Array<{ label: string; onClear: () => void }> = [];
  if (activeCategory) {
    const cat = categories.find((c) => c.slug === activeCategory);
    activeFiltersList.push({
      label: cat ? (locale === 'bn' ? cat.nameBn : cat.nameEn) : activeCategory,
      onClear: () => updateParam('category', null),
    });
  }
  if (activeQuery) {
    activeFiltersList.push({ label: `"${activeQuery}"`, onClear: () => updateParam('q', null) });
  }
  if (activeBrand) {
    activeFiltersList.push({ label: activeBrand, onClear: () => updateParam('brand', null) });
  }
  if (activeInStock) {
    activeFiltersList.push({ label: 'In Stock Only', onClear: () => updateParam('inStockOnly', null) });
  }
  if (activeDiscount) {
    activeFiltersList.push({ label: 'On Sale', onClear: () => updateParam('discountOnly', null) });
  }
  if (activeMaxPrice) {
    activeFiltersList.push({
      label: `Under ${formatBDT(Number(activeMaxPrice), locale)}`,
      onClear: () => updateParam('maxPrice', null),
    });
  }
  if (activeMinRating) {
    activeFiltersList.push({
      label: `${activeMinRating}+ Stars`,
      onClear: () => updateParam('minRating', null),
    });
  }

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-sm font-bold text-[#1C2922]">
          {locale === 'bn' ? 'ক্যাটাগরি' : 'Categories'}
        </h3>
        <ul className="mt-2.5 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => updateParam('category', null)}
              className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                !activeCategory ? 'bg-[#174D35] text-white' : 'text-[#404943] hover:bg-[#EAF3E9]'
              }`}
            >
              {locale === 'bn' ? 'সকল ক্যাটাগরি' : 'All Categories'}
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => updateParam('category', cat.slug)}
                className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-[#174D35] text-white'
                    : 'text-[#404943] hover:bg-[#EAF3E9]'
                }`}
              >
                {locale === 'bn' ? cat.nameBn : cat.nameEn}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-[#174D35]/10 pt-5">
        <h3 className="font-display text-sm font-bold text-[#1C2922]">
          {locale === 'bn' ? 'সর্বোচ্চ মূল্য' : 'Price Ceiling'}
        </h3>
        <div className="mt-2.5 space-y-1.5">
          {[
            { label: locale === 'bn' ? 'সকল মূল্য' : 'Any price', val: '' },
            { label: `${locale === 'bn' ? 'অনূর্ধ্ব' : 'Under'} ৳150`, val: '15000' },
            { label: `${locale === 'bn' ? 'অনূর্ধ্ব' : 'Under'} ৳350`, val: '35000' },
            { label: `${locale === 'bn' ? 'অনূর্ধ্ব' : 'Under'} ৳600`, val: '60000' },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2 text-xs text-[#404943] cursor-pointer">
              <input
                type="radio"
                name="maxPrice"
                checked={activeMaxPrice === opt.val}
                onChange={() => updateParam('maxPrice', opt.val || null)}
                className="accent-[#174D35]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-[#174D35]/10 pt-5">
        <h3 className="font-display text-sm font-bold text-[#1C2922]">
          {locale === 'bn' ? 'ব্র্যান্ড ও উৎস' : 'Brands & Farms'}
        </h3>
        <select
          value={activeBrand}
          onChange={(e) => updateParam('brand', e.target.value || null)}
          aria-label="Filter by brand"
          className="mt-2 h-10 w-full rounded-lg border border-[#C0C9C1] bg-white px-2.5 text-xs text-[#1C2922] focus:border-[#174D35] focus:outline-none"
        >
          <option value="">{locale === 'bn' ? 'সকল ব্র্যান্ড' : 'All Producers'}</option>
          {allBrands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[#174D35]/10 pt-5 space-y-2.5">
        <label className="flex items-center gap-2.5 text-xs font-medium text-[#1C2922] cursor-pointer">
          <input
            type="checkbox"
            checked={activeInStock}
            onChange={(e) => updateParam('inStockOnly', e.target.checked ? 'true' : null)}
            className="h-4 w-4 rounded accent-[#174D35]"
          />
          <span>{locale === 'bn' ? 'এই জোনে স্টকে আছে' : 'In stock in my zone'}</span>
        </label>

        <label className="flex items-center gap-2.5 text-xs font-medium text-[#1C2922] cursor-pointer">
          <input
            type="checkbox"
            checked={activeDiscount}
            onChange={(e) => updateParam('discountOnly', e.target.checked ? 'true' : null)}
            className="h-4 w-4 rounded accent-[#174D35]"
          />
          <span>{locale === 'bn' ? 'শুধুমাত্র ছাড়ের পণ্য' : 'Discounted offers only'}</span>
        </label>

        <label className="flex items-center gap-2.5 text-xs font-medium text-[#1C2922] cursor-pointer">
          <input
            type="checkbox"
            checked={activeMinRating === '4.8'}
            onChange={(e) => updateParam('minRating', e.target.checked ? '4.8' : null)}
            className="h-4 w-4 rounded accent-[#174D35]"
          />
          <span>{locale === 'bn' ? '৪.৮+ রেটিং' : 'Top rated (4.8+ stars)'}</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-7 sm:px-6 lg:px-10">
      {/* Breadcrumb & Header */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#78837B] flex items-center gap-2">
        <button type="button" onClick={() => navigate('/')} className="hover:text-[#174D35]">
          {copy.navHome}
        </button>
        <span>/</span>
        <span className="font-semibold text-[#1C2922]">{copy.shopBreadcrumb}</span>
      </nav>

      <div className="mt-3 flex flex-col justify-between gap-4 border-b border-[#174D35]/10 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
            {activeCategory
              ? (() => {
                  const found = categories.find((c) => c.slug === activeCategory);
                  return found ? (locale === 'bn' ? found.nameBn : found.nameEn) : copy.shopBreadcrumb;
                })()
              : copy.shopBreadcrumb}
          </h1>
          <p className="mt-1 text-sm text-[#78837B] tabular-nums">
            {loading
              ? 'Loading products...'
              : `${products.length} ${locale === 'bn' ? 'টি পণ্য পাওয়া গেছে' : 'items available'} · ${
                  selectedZone ? (locale === 'bn' ? selectedZone.nameBn : selectedZone.nameEn) : ''
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#174D35]/20 bg-white px-3.5 text-xs font-semibold text-[#1C2922] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#174D35]" />
            <span>{copy.filters}</span>
          </button>

          <label className="flex items-center gap-2 text-xs text-[#78837B]">
            <span className="hidden sm:inline">{copy.sortBy}:</span>
            <select
              value={activeSort}
              onChange={(e) => updateParam('sort', e.target.value === 'recommended' ? null : e.target.value)}
              className="min-h-[40px] rounded-lg border border-[#174D35]/20 bg-white px-3 text-xs font-semibold text-[#1C2922] focus:border-[#174D35] focus:outline-none"
            >
              <option value="recommended">{locale === 'bn' ? 'সাজেশন অনুযায়ী' : 'Recommended'}</option>
              <option value="best_selling">{locale === 'bn' ? 'সর্বাধিক বিক্রিত' : 'Best Selling'}</option>
              <option value="price_asc">{locale === 'bn' ? 'কম থেকে বেশি দাম' : 'Price: Low to High'}</option>
              <option value="price_desc">{locale === 'bn' ? 'বেশি থেকে কম দাম' : 'Price: High to Low'}</option>
              <option value="newest">{locale === 'bn' ? 'নতুন আগমন' : 'Fresh Arrivals'}</option>
            </select>
          </label>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFiltersList.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFiltersList.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={f.onClear}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3E9] px-3 py-1 text-xs font-semibold text-[#174D35] hover:bg-[#d7e6db]"
            >
              <span>{f.label}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#BA1A1A] hover:underline ml-1"
          >
            {copy.resetFilters}
          </button>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="mt-6 grid gap-7 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-32 rounded-xl border border-[#174D35]/10 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between pb-3 border-b border-[#174D35]/10 mb-4">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[#1C2922]">
                <Filter className="h-4 w-4 text-[#174D35]" />
                {copy.filters}
              </span>
              {activeFiltersList.length > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-[#174D35] hover:underline"
                >
                  {copy.resetFilters}
                </button>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-xl bg-white border border-[#174D35]/10" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#174D35]/10 bg-white px-6 py-16 text-center">
              <h2 className="font-display text-xl font-bold text-[#1C2922]">
                {locale === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি' : 'No matching groceries found'}
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#78837B]">
                {locale === 'bn'
                  ? 'অনুগ্রহ করে ফিল্টার পরিবর্তন করুন অথবা অন্য কীওয়ার্ড দিয়ে খুঁজুন।'
                  : 'Try clearing a filter or searching with another term such as "ilish", "begun", or "rice".'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 min-h-[44px] rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white"
              >
                {copy.resetFilters}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5">
                {products.slice(0, visibleCount).map((product, idx) => (
                  <ProductCard key={product.id} product={product} eager={idx < 4} />
                ))}
              </div>

              {visibleCount < products.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="min-h-[44px] rounded-lg border border-[#174D35]/20 bg-white px-6 text-sm font-semibold text-[#174D35] hover:bg-[#EAF3E9]"
                  >
                    {copy.loadMore} ({products.length - visibleCount} more)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#1C2922]/45" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative flex w-80 max-w-[85vw] flex-col bg-white p-5 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#174D35]/10 pb-3 mb-4">
              <h2 className="font-display text-lg font-bold text-[#1C2922]">{copy.filters}</h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#EAF3E9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 min-h-[44px] w-full rounded-lg bg-[#174D35] text-sm font-semibold text-white"
            >
              {locale === 'bn' ? 'ফলাফল দেখুন' : 'Apply Filters'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
