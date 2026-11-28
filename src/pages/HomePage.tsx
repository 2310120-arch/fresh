import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../shared/i18n';
import { formatBDT } from '../shared/money';
import { ProductCard, type StorefrontProduct } from '../components/ui/ProductCard';

export function HomePage() {
  const { locale, categories, selectedZone, navigate, pushToast } = useApp();
  const copy = t(locale);
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/v1/products?zoneId=${selectedZone?.id ?? 'zone-dhaka-north'}`)
      .then((r) => r.json())
      .then((data) => setProducts(data.products ?? []))
      .finally(() => setLoading(false));
  }, [selectedZone?.id]);

  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 8);
  const bestSellers = products.filter((p) => p.isBestSeller && !p.isFeatured).slice(0, 4);
  const freshArrivals = products.filter((p) => p.isFreshArrival).slice(0, 4);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    pushToast(
      locale === 'bn'
        ? 'সাপ্তাহিক তাজা বাজারের অফার ইমেইলে সাবস্ক্রাইব হয়েছে!'
        : 'Subscribed to weekly harvest alerts and coupon drops!',
      'success'
    );
    setNewsletterEmail('');
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Split Hero + 4-Column Benefit Bar */}
      <section className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 lg:px-10">
        <div className="grid items-stretch overflow-hidden rounded-2xl border border-[#174D35]/10 bg-white shadow-card lg:grid-cols-12">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6 lg:p-12">
            <p className="text-xs font-semibold text-[#366A24]">
              {selectedZone
                ? `${locale === 'bn' ? selectedZone.nameBn : selectedZone.nameEn} · ${selectedZone.etaExpressLabel} Express`
                : 'Dhaka · Chattogram · Jashore'}
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[46px] font-bold leading-[1.12] tracking-[-0.02em] text-[#1C2922] text-balance">
              {copy.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#404943]">
              {copy.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white hover:bg-[#003521] transition-colors whitespace-nowrap"
              >
                <span>{copy.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#categories"
                className="min-h-[48px] inline-flex items-center rounded-lg border border-[#174D35]/20 bg-[#EAF3E9] px-5 text-sm font-semibold text-[#174D35] hover:bg-[#d7e6db] transition-colors whitespace-nowrap"
              >
                {copy.heroSecondaryCta}
              </a>
            </div>

            {selectedZone && (
              <p className="mt-6 text-xs text-[#78837B] tabular-nums">
                {locale === 'bn'
                  ? `ডেলিভারি ফি ${formatBDT(selectedZone.feeUnderThresholdPoisha, locale)} (${formatBDT(selectedZone.orderThresholdPoisha, locale)}+ অর্ডারে ${formatBDT(selectedZone.feeAtOrAbovePoisha, locale)}), ${formatBDT(selectedZone.freeDeliveryThresholdPoisha, locale)}+ অর্ডারে ফ্রি।`
                  : `Standard delivery ${formatBDT(selectedZone.feeUnderThresholdPoisha, 'en')} under ${formatBDT(selectedZone.orderThresholdPoisha, 'en')} · ${formatBDT(selectedZone.feeAtOrAbovePoisha, 'en')} above · Free over ${formatBDT(selectedZone.freeDeliveryThresholdPoisha, 'en')}`}
              </p>
            )}
          </div>

          <div className="relative min-h-[260px] lg:col-span-6 lg:min-h-[440px]">
            <img
              src="/src/assets/images/hero_fresh_produce_1795852571784.jpg"
              alt="FreshBasket woven basket with farm-fresh vegetables, mangoes, eggs, and organic rice"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* 4-Column Benefit Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Clock, title: copy.benefit1Title, desc: copy.benefit1Desc },
            { icon: PackageCheck, title: copy.benefit2Title, desc: copy.benefit2Desc },
            { icon: Truck, title: copy.benefit3Title, desc: copy.benefit3Desc },
            { icon: ShieldCheck, title: copy.benefit4Title, desc: copy.benefit4Desc },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 rounded-xl border border-[#174D35]/10 bg-white p-4 shadow-card"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF3E9] text-[#174D35]">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#1C2922]">{item.title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#78837B]">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10-Category Visual Grid */}
      <section id="categories" className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1C2922]">
              {copy.categoriesHeading}
            </h2>
            <p className="mt-1 text-sm text-[#78837B]">{copy.categoriesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-semibold text-[#174D35] hover:underline whitespace-nowrap shrink-0"
          >
            {copy.viewAll}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/shop?category=${cat.slug}`)}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#174D35]/10 bg-white text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAF3E9]">
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={locale === 'bn' ? cat.nameBn : cat.nameEn}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#EAF3E9] text-[#174D35]">
                    <Leaf className="h-7 w-7 opacity-75" />
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="font-display text-sm font-semibold text-[#1C2922] group-hover:text-[#174D35] line-clamp-1">
                  {locale === 'bn' ? cat.nameBn : cat.nameEn}
                </p>
                <p className="mt-0.5 text-[11px] text-[#78837B] line-clamp-1">
                  {cat.isPerishable
                    ? locale === 'bn'
                      ? '২৪ ঘণ্টা গ্যারান্টি'
                      : '1-day fresh guarantee'
                    : locale === 'bn'
                      ? '৭ দিনের রিটার্ন'
                      : '7-day return eligible'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products Grid (4-col desktop / 2-col mobile) */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1C2922]">
              {copy.featuredHeading}
            </h2>
            <p className="mt-1 text-sm text-[#78837B]">{copy.featuredSub}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#174D35] hover:underline whitespace-nowrap shrink-0"
          >
            <span>{copy.viewAll}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl bg-white border border-[#174D35]/10" />
            ))}
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} eager={idx < 4} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Promo Banner */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="grid items-stretch overflow-hidden rounded-2xl bg-[#174D35] text-white lg:grid-cols-12">
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
            <p className="text-xs font-semibold text-[#F4B942]">
              {locale === 'bn' ? 'কুপন কোড: FRESH50 · BANGLA10' : 'Use code FRESH50 (৳50 off) or BANGLA10 (10% off)'}
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white text-balance">
              {copy.promoHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#EAF3E9]/90">{copy.promoBody}</p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => navigate('/shop?discountOnly=true')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#F4B942] px-5 text-sm font-bold text-[#1C2922] hover:bg-[#f8bd45] transition-colors"
              >
                <span>{copy.promoCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="min-h-[220px] lg:col-span-6">
            <img
              src="/src/assets/images/promo_harvest_deals_1795852572399.jpg"
              alt="Cold-pressed mustard oil, fresh spinach, shallots, garlic, and turmeric on stone counter"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1C2922]">
                {copy.bestSellersHeading}
              </h2>
              <p className="mt-1 text-sm text-[#78837B]">{copy.bestSellersSub}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?sort=best_selling')}
              className="text-sm font-semibold text-[#174D35] hover:underline whitespace-nowrap shrink-0"
            >
              {copy.viewAll}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Fresh Arrivals */}
      {freshArrivals.length > 0 && (
        <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1C2922]">
                {locale === 'bn' ? 'নতুন মৌসুমি সংগ্রহ' : 'Fresh Arrivals'}
              </h2>
              <p className="mt-1 text-sm text-[#78837B]">
                {locale === 'bn'
                  ? 'আজকের সকালের খামার থেকে সরাসরি আসা তাজা পণ্য।'
                  : 'Newly harvested produce, river catch, and artisan pantry drops.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?sort=newest')}
              className="text-sm font-semibold text-[#174D35] hover:underline whitespace-nowrap shrink-0"
            >
              {copy.viewAll}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {freshArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Sourcing Trust & Sample Customer Testimonials */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
        <div className="rounded-2xl border border-[#174D35]/10 bg-white p-6 sm:p-10 shadow-card">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#1C2922]">
              {copy.trustHeading}
            </h2>
            <p className="mt-1.5 text-sm text-[#78837B]">{copy.trustSub}</p>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {[
              {
                quote:
                  'Switched our weekly family grocery run to FreshBasket—having zone-accurate stock means no surprise missing items at delivery.',
                author: 'Samira Karim',
                role: 'Household Member · Gulshan 2 (Sample)',
              },
              {
                quote:
                  'For Padma Hilsa and river Rui, the variable-weight packing slip shows exact grams and adjusts the COD bill transparently.',
                author: 'Mahmudul Hasan',
                role: 'Home Cook · Dhanmondi (Sample)',
              },
              {
                quote:
                  'Switching between English and বাংলা lets both my parents and me verify brands, weights, and delivery slots easily.',
                author: 'Anika Tabassum',
                role: 'Architect · Nasirabad, Chattogram (Sample)',
              },
            ].map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-xl border border-[#174D35]/10 bg-[#F7F8F2] p-5"
              >
                <p className="text-sm leading-relaxed text-[#1C2922]">“{item.quote}”</p>
                <footer className="mt-4 pt-3 border-t border-[#174D35]/10">
                  <p className="text-sm font-semibold text-[#174D35]">{item.author}</p>
                  <p className="text-xs text-[#78837B]">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>

          {/* Newsletter Strip */}
          <form
            onSubmit={handleNewsletter}
            className="mt-8 flex flex-col justify-between gap-4 rounded-xl bg-[#EAF3E9] p-5 sm:flex-row sm:items-center"
          >
            <div>
              <h3 className="font-display text-base font-bold text-[#174D35]">
                {locale === 'bn' ? 'সাপ্তাহিক মৌসুমি বাজার ও ছাড়ের খবর পান' : 'Weekly Harvest & Deal Dispatch'}
              </h3>
              <p className="text-xs text-[#404943]">
                {locale === 'bn'
                  ? 'নতুন মৌসুমি ফল, পদ্মার মাছ ও কুপন কোড সরাসরি ইনবক্সে।'
                  : 'Seasonal Rajshahi mangoes, winter vegetables, and member coupons once a week.'}
              </p>
            </div>
            <div className="flex w-full max-w-md gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email address for weekly dispatch"
                className="h-11 flex-1 rounded-lg border border-[#174D35]/20 bg-white px-3.5 text-sm focus:border-[#174D35] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-[#174D35] px-5 text-sm font-semibold text-white hover:bg-[#003521] whitespace-nowrap"
              >
                {locale === 'bn' ? 'সাবস্ক্রাইব' : 'Subscribe'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
