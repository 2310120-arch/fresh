import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingBasket,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { t } from '../../shared/i18n';
import { calculateDiscountPercent, formatBDT } from '../../shared/money';
import { ProductVisual } from './ProductVisual';

interface SearchSuggestion {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  pricePoisha: number;
  compareAtPoisha?: number | null;
  unitLabelEn: string;
  unitLabelBn?: string;
  inStockInZone: boolean;
  illustrationKey?: string;
  imageUrl?: string;
}

export function Header() {
  const {
    locale,
    toggleLocale,
    zones,
    selectedZone,
    setSelectedZoneId,
    cartCount,
    cartQuote,
    wishlist,
    customer,
    route,
    navigate,
    setCartDrawerOpen,
    setAuthModalOpen,
  } = useApp();

  const copy = t(locale);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);

  const currentPath = route.split('?')[0];

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
      if (zoneRef.current && !zoneRef.current.contains(e.target as Node)) {
        setZoneMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`/api/v1/search/suggest?q=${encodeURIComponent(q)}&zoneId=${selectedZone?.id ?? ''}`)
        .then((r) => r.json())
        .then((data) => {
          setSuggestions(data.suggestions ?? []);
          setShowSuggestions(true);
          setActiveIndex(-1);
        })
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedZone?.id]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const q = searchQuery.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const chosen = suggestions[activeIndex];
      setShowSuggestions(false);
      navigate(`/product/${chosen.slug}`);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const navItems = [
    { label: copy.navHome, path: '/' },
    { label: copy.navShop, path: '/shop' },
    { label: copy.navAbout, path: '/about' },
    { label: copy.navContact, path: '/contact' },
    { label: copy.navAdmin, path: '/admin' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#174D35]/10 bg-[#F7F8F2]/92 backdrop-blur-md">
      {/* Primary Single-Row Navigation */}
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#174D35]/15 bg-white text-[#174D35] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#174D35] text-white">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 10h14l-1.5 9h-11L5 10z" strokeLinejoin="round" />
                <path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" strokeLinecap="round" />
                <path d="M12 13c1.5 0 2.5 1 2.5 2.5-1.5 0-2.5-1-2.5-2.5z" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-[#174D35]">
              {copy.brandName}
            </span>
          </a>
        </div>

        {/* Zone 2: 5 Concise Single-Line Nav Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const isActive =
              item.path === '/' ? currentPath === '/' : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors ${
                  isActive
                    ? 'border-b-2 border-[#174D35] font-semibold text-[#174D35]'
                    : 'text-[#404943] hover:text-[#174D35]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Zone, Language, Account, Saved & Primary Basket CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Delivery Zone Selector */}
          <div ref={zoneRef} className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setZoneMenuOpen((o) => !o)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#174D35]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#1C2922] hover:border-[#174D35]/40 transition-colors whitespace-nowrap shrink-0"
              aria-expanded={zoneMenuOpen}
            >
              <MapPin className="h-3.5 w-3.5 text-[#174D35]" />
              <span className="max-w-[140px] truncate">
                {selectedZone ? (locale === 'bn' ? selectedZone.cityBn : selectedZone.nameEn.split(',')[0]) : 'Dhaka'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#78837B]" />
            </button>

            {zoneMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#174D35]/15 bg-white p-2 shadow-card-hover z-50">
                <p className="px-2.5 py-1.5 text-xs font-semibold text-[#78837B]">
                  {locale === 'bn' ? 'আপনার ডেলিভারি জোন বেছে নিন' : 'Select delivery zone'}
                </p>
                {zones.map((z) => {
                  const active = z.id === selectedZone?.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(z.id);
                        setZoneMenuOpen(false);
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${
                        active ? 'bg-[#EAF3E9] text-[#174D35]' : 'hover:bg-[#F7F8F2] text-[#1C2922]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{locale === 'bn' ? z.nameBn : z.nameEn}</span>
                        <span className="text-[11px] text-[#70A85A]">{z.etaExpressLabel}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#78837B]">
                        {locale === 'bn' ? z.cityBn : z.cityEn} · Free over {formatBDT(z.freeDeliveryThresholdPoisha, locale)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Language Switcher EN / বাংলা */}
          <button
            type="button"
            onClick={toggleLocale}
            className="min-h-[40px] rounded-lg border border-[#174D35]/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#174D35] hover:bg-[#EAF3E9] transition-colors whitespace-nowrap shrink-0"
            aria-label="Switch language between English and Bangla"
          >
            {locale === 'en' ? 'EN / বাং' : 'বাং / EN'}
          </button>

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => navigate('/wishlist')}
            aria-label={copy.wishlist}
            className="relative hidden sm:flex h-10 w-10 items-center justify-center rounded-lg border border-[#174D35]/15 bg-white text-[#1C2922] hover:bg-[#EAF3E9] transition-colors shrink-0"
          >
            <Heart className="h-4 w-4" />
            {wishlist.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F4B942] px-1 text-[10px] font-bold text-[#1C2922] tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Account */}
          <button
            type="button"
            onClick={() => (customer ? navigate('/account') : setAuthModalOpen(true))}
            aria-label={customer ? copy.account : copy.signIn}
            className="hidden sm:flex h-10 items-center gap-1.5 rounded-lg border border-[#174D35]/15 bg-white px-3 text-xs font-semibold text-[#1C2922] hover:bg-[#EAF3E9] transition-colors whitespace-nowrap shrink-0"
          >
            <User className="h-4 w-4 text-[#174D35]" />
            <span className="max-w-[84px] truncate">
              {customer ? customer.name.split(' ')[0] : copy.signIn}
            </span>
          </button>

          {/* Primary Basket Button */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#174D35] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#003521] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBasket className="h-4 w-4" />
            <span className="tabular-nums">
              {cartCount > 0 ? `${cartCount} · ${formatBDT(cartQuote?.grandTotalPoisha ?? 0, locale)}` : copy.cart}
            </span>
          </button>
        </div>
      </div>

      {/* Storefront Search Utility Strip */}
      <div className="border-t border-[#174D35]/8 bg-white/80">
        <div className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 py-2 sm:px-6 lg:px-10">
          {/* Mobile Zone Pill */}
          <button
            type="button"
            onClick={() => setZoneMenuOpen((o) => !o)}
            className="inline-flex md:hidden min-h-[38px] items-center gap-1 rounded-lg bg-[#EAF3E9] px-2.5 text-xs font-semibold text-[#174D35] shrink-0"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span className="max-w-[90px] truncate">
              {selectedZone ? (locale === 'bn' ? selectedZone.cityBn : selectedZone.cityEn) : 'Dhaka'}
            </span>
          </button>

          <div ref={searchContainerRef} className="relative flex-1">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#78837B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                onKeyDown={handleSearchKeyDown}
                placeholder={copy.searchPlaceholder}
                aria-label="Search groceries"
                className="h-10 w-full rounded-xl border border-[#174D35]/15 bg-[#EAF3E9]/60 pl-10 pr-24 text-sm text-[#1C2922] placeholder:text-[#78837B] focus:border-[#174D35] focus:bg-white focus:outline-none transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 rounded-lg bg-[#174D35] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#003521] transition-colors"
              >
                {locale === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                className="absolute left-0 right-0 mt-1.5 rounded-xl border border-[#174D35]/15 bg-white p-1.5 shadow-card-hover z-50"
              >
                {suggestions.map((item, idx) => {
                  const discountPct = calculateDiscountPercent(
                    item.pricePoisha,
                    item.compareAtPoisha ?? null
                  );
                  const displayName = locale === 'bn' ? item.nameBn : item.nameEn;
                  const unitLabel = locale === 'bn' ? (item.unitLabelBn ?? item.unitLabelEn) : item.unitLabelEn;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      onClick={() => {
                        setShowSuggestions(false);
                        navigate(`/product/${item.slug}`);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                        idx === activeIndex ? 'bg-[#EAF3E9] text-[#174D35]' : 'hover:bg-[#F7F8F2]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductVisual
                          imageUrl={item.imageUrl}
                          illustrationKey={item.illustrationKey}
                          alt={displayName}
                          compact
                          eager
                          className="h-11 w-14 shrink-0 rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1C2922]">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-[#78837B]">
                            {unitLabel} ·{' '}
                            {item.inStockInZone
                              ? locale === 'bn'
                                ? 'স্টকে আছে'
                                : 'In stock in zone'
                              : locale === 'bn'
                                ? 'স্টক নেই'
                                : 'Unavailable in zone'}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-right">
                        {discountPct > 0 && (
                          <span className="rounded-full bg-[#F4B942] px-2 py-0.5 text-[10px] font-bold text-[#1C2922] tabular-nums">
                            {discountPct}% OFF
                          </span>
                        )}
                        <div className="flex flex-col items-end">
                          <span className="font-display font-bold text-[#174D35] tabular-nums">
                            {formatBDT(item.pricePoisha, locale)}
                          </span>
                          {item.compareAtPoisha && item.compareAtPoisha > item.pricePoisha && (
                            <span className="text-[11px] text-[#78837B] line-through tabular-nums">
                              {formatBDT(item.compareAtPoisha, locale)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#1C2922]/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative flex w-80 max-w-[85vw] flex-col bg-[#F7F8F2] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#174D35]/10 pb-4">
              <span className="font-display text-lg font-bold text-[#174D35]">{copy.brandName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#1C2922]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(item.path);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1C2922] hover:bg-[#EAF3E9]"
                >
                  <span>{item.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/wishlist');
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1C2922] hover:bg-[#EAF3E9]"
              >
                <span>{copy.wishlist} ({wishlist.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (customer) navigate('/account');
                  else setAuthModalOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#1C2922] hover:bg-[#EAF3E9]"
              >
                <span>{customer ? customer.name : copy.signIn}</span>
              </button>
            </div>

            <div className="mt-auto border-t border-[#174D35]/10 pt-4">
              <p className="text-xs font-semibold text-[#78837B] mb-2">{copy.deliverTo}</p>
              <div className="space-y-1.5">
                {zones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setSelectedZoneId(z.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                      z.id === selectedZone?.id
                        ? 'bg-[#174D35] text-white'
                        : 'bg-white text-[#1C2922] border border-[#174D35]/10'
                    }`}
                  >
                    {locale === 'bn' ? z.nameBn : z.nameEn}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
