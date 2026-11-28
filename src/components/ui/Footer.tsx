import React from 'react';
import { useApp } from '../../context/AppContext';
import { t } from '../../shared/i18n';

export function Footer() {
  const { locale, navigate, categories } = useApp();
  const copy = t(locale);

  return (
    <footer className="border-t border-[#174D35]/10 bg-[#111E18] text-[#E5F5E9]">
      <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#174D35] text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 10h14l-1.5 9h-11L5 10z" strokeLinejoin="round" />
                  <path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" strokeLinecap="round" />
                </svg>
              </span>
              <span className="font-display text-xl font-bold text-white">{copy.brandName}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#9CD3B3]">
              {locale === 'bn'
                ? 'ঢাকা, চট্টগ্রাম ও যশোরে তাজা শাকসবজি, পদ্মার মাছ এবং নিত্যপ্রয়োজনীয় পণ্যের বিশ্বস্ত অনলাইন সুপারমার্কেট।'
                : 'Everyday Freshness across Dhaka, Chattogram, and Jashore. Farm-direct produce, chilled river fish, and pantry essentials delivered in scheduled slots.'}
            </p>
            <p className="mt-4 text-xs text-[#78837B]">
              Hotline: +880 9612-334455 · 7:30 AM – 11:00 PM
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {locale === 'bn' ? 'জনপ্রিয় বিভাগ' : 'Popular Aisles'}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#9CD3B3]">
              {categories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/shop?category=${cat.slug}`)}
                    className="hover:text-white transition-colors"
                  >
                    {locale === 'bn' ? cat.nameBn : cat.nameEn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {locale === 'bn' ? 'গ্রাহক সেবা' : 'Customer Care'}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#9CD3B3]">
              <li>
                <button type="button" onClick={() => navigate('/shop')} className="hover:text-white">
                  {copy.navShop}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/account')} className="hover:text-white">
                  {locale === 'bn' ? 'আমার অর্ডার ট্র্যাকিং' : 'Track My Orders'}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white">
                  {copy.navAbout}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/contact')} className="hover:text-white">
                  {copy.navContact} & FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/admin')} className="hover:text-white">
                  {locale === 'bn' ? 'ওয়্যারহাউস ও অ্যাডমিন প্যানেল' : 'Store Operations Console'}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              {locale === 'bn' ? 'মূল্য পরিশোধ ও নিরাপত্তা' : 'Accepted Payments'}
            </h3>
            <p className="mt-3 text-sm text-[#9CD3B3]">
              Cash on Delivery · bKash · Nagad · Visa / Mastercard (via SSLCommerz)
            </p>
            <p className="mt-4 text-xs text-[#9CD3B3]/80 leading-relaxed">
              {locale === 'bn'
                ? '৭ দিনের প্যাকেটজাত রিটার্ন এবং ২৪ ঘণ্টার পচনশীল পণ্যের গ্যারান্টি।'
                : '7-day return policy on unopened packaged goods · 24-hour freshness guarantee on perishables.'}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#78837B] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} FreshBasket Bangladesh. All prices in BDT (৳).</p>
          <p>Dhaka · Chattogram · Jashore</p>
        </div>
      </div>
    </footer>
  );
}
