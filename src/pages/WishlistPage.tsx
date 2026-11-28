import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProductCard, type StorefrontProduct } from '../components/ui/ProductCard';

export function WishlistPage() {
  const { locale, wishlist, selectedZone, navigate } = useApp();
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/v1/products?zoneId=${selectedZone?.id ?? 'zone-dhaka-north'}`)
      .then((r) => r.json())
      .then((data) => {
        const all: StorefrontProduct[] = data.products ?? [];
        setProducts(all.filter((p) => wishlist.includes(p.id)));
      })
      .finally(() => setLoading(false));
  }, [wishlist, selectedZone?.id]);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10">
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C2922]">
        {locale === 'bn' ? 'সংরক্ষিত পছন্দের পণ্য' : 'Saved Groceries'}
      </h1>
      <p className="mt-1 text-sm text-[#78837B]">
        {locale === 'bn'
          ? 'নিয়মিত বাজারের পণ্যগুলো এখানে সংরক্ষণ করে রাখুন।'
          : 'Keep your household staples one tap away.'}
      </p>

      {loading ? (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#174D35]/10 bg-white p-12 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF3E9] text-[#174D35]">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#1C2922]">No saved items yet</h2>
          <p className="mt-1.5 text-sm text-[#78837B]">
            Tap the heart icon on any product to save it for your next grocery run.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="mt-5 min-h-[44px] rounded-lg bg-[#174D35] px-6 text-sm font-semibold text-white"
          >
            Explore Groceries
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {products.map((p, idx) => (
            <ProductCard key={p.id} product={p} eager={idx < 4} />
          ))}
        </div>
      )}
    </div>
  );
}
