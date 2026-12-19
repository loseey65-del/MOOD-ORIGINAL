'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Gift,
  Package,
  Truck,
  ShieldCheck,
  Search,
  Star,
  ChevronDown,
  MessageCircle,
  Check,
  Eye,
  SlidersHorizontal,
  Menu,
  X,
  Smartphone,
  Wand2,
  PackageCheck,
} from 'lucide-react';
import type { CartItem, Perfume, SiteSettings } from '@/lib/types';
import { PerfumeModal } from './PerfumeModal';
import { CartDrawer } from './CartDrawer';
import { LuxurySplash } from './LuxurySplash';
import { CustomScentSection } from './CustomScentSection';
import { AppExperience } from './AppExperience';
import { OrderTrackerSection } from './OrderTrackerSection';

interface StorefrontAppProps {
  initialSettings: SiteSettings;
  initialPerfumes: Perfume[];
}

const BAG_STORAGE_KEY = 'mood_bag_v2';

function renderTrustIcon(iconName: string) {
  switch (iconName) {
    case 'gift':
      return <Gift className="w-5 h-5 text-gold" />;
    case 'package':
      return <Package className="w-5 h-5 text-gold" />;
    case 'truck':
      return <Truck className="w-5 h-5 text-gold" />;
    case 'shield':
      return <ShieldCheck className="w-5 h-5 text-gold" />;
    default:
      return <Sparkles className="w-5 h-5 text-gold" />;
  }
}

export function StorefrontApp({
  initialSettings,
  initialPerfumes,
}: StorefrontAppProps) {
  const settings = initialSettings;
  const perfumes = initialPerfumes;

  const [activeMood, setActiveMood] = useState<string>('الكل');
  const [activeCategory, setActiveCategory] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [cardSizes, setCardSizes] = useState<Record<string, '30ml' | '50ml'>>({});
  const [selectedPerfume, setSelectedPerfume] = useState<Perfume | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    settings.faqs?.[0]?.id || null
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string>('');
  const [isAndroidApp, setIsAndroidApp] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.userAgent.includes('MOODAndroidApp')) {
      setIsAndroidApp(true);
    }
  }, []);

  // Load saved bag from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist bag
  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2600);
  }

  function getSelectedSize(perfume: Perfume): '30ml' | '50ml' {
    const chosen = cardSizes[perfume.id];
    if (chosen === '30ml' && perfume.available30ml) return '30ml';
    if (chosen === '50ml' && perfume.available50ml) return '50ml';
    return perfume.available50ml ? '50ml' : '30ml';
  }

  function handleAddToCart(perfume: Perfume, size: '30ml' | '50ml', qty = 1) {
    const unitPrice = size === '30ml' ? perfume.price30ml : perfume.price50ml;
    const sizeLabel = size === '30ml' ? '30 مل' : '50 مل';

    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.perfumeId === perfume.id && item.size === size
      );
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [
        ...prev,
        {
          perfumeId: perfume.id,
          name: perfume.name,
          englishName: perfume.englishName,
          size,
          sizeLabel,
          unitPrice,
          qty,
          imageUrl: perfume.imageUrl,
          accent: perfume.accent,
        },
      ];
    });

    showToast(`تمت إضافة ${perfume.name} (${sizeLabel}) إلى الحقيبة`);
  }

  function handleUpdateQty(perfumeId: string, size: '30ml' | '50ml', delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.perfumeId === perfumeId && item.size === size
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function handleRemoveItem(perfumeId: string, size: '30ml' | '50ml') {
    setCart((prev) =>
      prev.filter((item) => !(item.perfumeId === perfumeId && item.size === size))
    );
  }

  const filteredPerfumes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = perfumes.filter((p) => {
      const moodOk = activeMood === 'الكل' || p.mood === activeMood;
      const catOk = activeCategory === 'الكل' || p.category === activeCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.englishName.toLowerCase().includes(q) ||
        p.topNote.toLowerCase().includes(q) ||
        p.heartNote.toLowerCase().includes(q) ||
        p.baseNote.toLowerCase().includes(q);
      return moodOk && catOk && searchOk;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price30ml - b.price30ml);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price50ml - a.price50ml);
    }
    return list;
  }, [perfumes, activeMood, activeCategory, searchQuery, sortBy]);

  const totalBagCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const whatsappClean = (settings.whatsappNumber || '201000000000').replace(/\D/g, '');
  const whatsappDirectUrl = `https://wa.me/${whatsappClean}`;

  const themeVars = {
    '--mood-primary': settings.primaryColor || '#1A1310',
    '--mood-accent': settings.accentColor || '#C8A46D',
    '--mood-velvet': settings.velvetColor || '#6E1423',
  } as React.CSSProperties;

  return (
    <div style={themeVars} className="min-h-screen w-full overflow-x-clip bg-ivory text-espresso">
      <LuxurySplash settings={settings} />

      {/* Announcement Bar (slim & clipped on mobile, hidden inside native app) */}
      {!isAndroidApp && settings.announcementEnabled && settings.announcementText && (
        <div className="bg-espresso text-ivory text-[11px] sm:text-xs py-2 px-3 text-center border-b border-gold/25">
          <p className="font-medium tracking-wide max-w-5xl mx-auto truncate">
            {settings.announcementText}
          </p>
        </div>
      )}

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-md border-b border-sand/80">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          <a href="#top" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
            <img
              src={settings.appIconUrl || '/images/app-icon.png'}
              alt={settings.brandName}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl object-cover border border-gold/55 shadow-sm shrink-0"
            />
            <div className="leading-tight min-w-0">
              <span className="font-display text-sm sm:text-xl lg:text-2xl font-bold text-espresso tracking-wide block truncate">
                {settings.brandName}
              </span>
              <span className="block text-[10px] sm:text-[11px] text-muted font-medium truncate">
                {settings.brandTagline}
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-charcoal shrink-0">
            <a href="#collection" className="hover:text-gold transition">
              التشكيلة
            </a>
            {settings.customRequestEnabled && (
              <a href="#custom-scent" className="hover:text-gold transition">
                عطر خاص
              </a>
            )}
            {settings.packagingEnabled && (
              <a href="#packaging" className="hover:text-gold transition">
                التغليف المخملي
              </a>
            )}
            <a href="#story" className="hover:text-gold transition">
              معاييرنا
            </a>
            {settings.testimonialsEnabled && (
              <a href="#testimonials" className="hover:text-gold transition">
                آراء العملاء
              </a>
            )}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {!isAndroidApp && settings.appEnabled && (
              <button
                type="button"
                onClick={() => setAppModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-gold/55 bg-cream/90 text-espresso text-xs font-bold hover:bg-gold/25 transition cursor-pointer"
                aria-label="تحميل تطبيق الأندرويد"
              >
                <Smartphone className="w-3.5 h-3.5 text-gold shrink-0" />
                <span>التطبيق APK</span>
              </button>
            )}

            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-sand bg-cream/70 text-espresso text-xs font-bold hover:border-gold transition"
            >
              <MessageCircle className="w-3.5 h-3.5 text-gold" />
              <span>واتساب</span>
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-espresso text-ivory text-xs sm:text-sm font-bold hover:bg-charcoal transition cursor-pointer shadow-sm"
              aria-label="فتح حقيبة التسوق"
            >
              <ShoppingBag className="w-4 h-4 text-goldLight" />
              <span className="hidden sm:inline">الحقيبة</span>
              {totalBagCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-gold text-espresso text-[11px] font-extrabold">
                  {totalBagCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-sand bg-cream/70 flex items-center justify-center text-espresso cursor-pointer"
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-sand bg-ivory px-4 py-4 space-y-2.5 text-sm font-semibold">
            <a
              href="#collection"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-xl hover:bg-cream"
            >
              التشكيلة
            </a>
            {settings.customRequestEnabled && (
              <a
                href="#custom-scent"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 px-3 rounded-xl hover:bg-cream"
              >
                اطلب عطرك الخاص
              </a>
            )}
            {settings.packagingEnabled && (
              <a
                href="#packaging"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 px-3 rounded-xl hover:bg-cream"
              >
                التغليف المخملي
              </a>
            )}
            <a
              href="#story"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 px-3 rounded-xl hover:bg-cream"
            >
              معاييرنا
            </a>
            {!isAndroidApp && settings.appEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAppModalOpen(true);
                }}
                className="w-full text-right py-2 px-3 rounded-xl hover:bg-cream text-espresso font-bold flex items-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-gold" />
                <span>تحميل تطبيق الأندرويد (v{settings.appVersion})</span>
              </button>
            )}
            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block py-2 px-3 rounded-xl text-gold font-bold"
            >
              تواصل مباشر عبر واتساب
            </a>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden bg-espresso text-ivory luxury-grain"
      >
        <div className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-velvet/30 blur-3xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 lg:py-22 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center relative z-10">
          {/* Hero Showcase Visual */}
          <div className="lg:col-span-5 lg:order-2 flex justify-center">
            <div className="relative w-full max-w-[290px] sm:max-w-sm rounded-3xl bg-charcoal/90 border border-gold/35 p-3 sm:p-4 shadow-2xl">
              <div className="relative aspect-[4/4.5] sm:aspect-[3/4] w-full rounded-2xl overflow-hidden bg-espresso">
                <img
                  src={settings.heroImageUrl || '/images/hero-noir.jpg'}
                  alt={settings.brandName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-transparent to-transparent" />
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-espresso/85 backdrop-blur border border-gold/40 text-goldLight text-[10px] font-bold">
                  {settings.heroCardBadge}
                </span>
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-gold text-espresso text-[10px] font-extrabold">
                  30 / 50 مل
                </span>
                <div className="absolute bottom-3 right-3 left-3">
                  <h2 className="font-editorial text-xl sm:text-2xl text-ivory font-bold leading-tight">
                    {settings.heroCardTitle}
                  </h2>
                  <p className="text-[11px] text-ivory/80 mt-0.5 truncate">
                    {settings.heroCardSubtitle}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:order-1 space-y-4 sm:space-y-6 text-center lg:text-right">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-gold/35 bg-charcoal/80 text-goldLight text-[11px] sm:text-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              <span>{settings.heroBadge}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.22] text-ivory">
              {settings.heroTitle}{' '}
              <span className="text-goldLight">{settings.heroHighlight}</span>
            </h1>

            <p className="text-ivory/80 text-sm sm:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0">
              {settings.heroSubtitle}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3.5 pt-1">
              <a
                href="#collection"
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-7 py-3 sm:py-3.5 rounded-full bg-gold text-espresso font-extrabold text-xs sm:text-base hover:bg-goldLight transition shadow-xl shadow-gold/15"
              >
                <span>{settings.heroPrimaryCta}</span>
              </a>

              {settings.customRequestEnabled && (
                <a
                  href="#custom-scent"
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-6 py-3 sm:py-3.5 rounded-full border border-gold/40 bg-velvet/80 text-ivory font-bold text-xs sm:text-base hover:bg-velvet transition"
                >
                  <Wand2 className="w-3.5 h-3.5 text-goldLight shrink-0" />
                  <span>اطلب عطرك الخاص</span>
                </a>
              )}

              {!isAndroidApp && settings.appEnabled && (
                <button
                  type="button"
                  onClick={() => setAppModalOpen(true)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-gold/35 bg-ivory/10 text-goldLight font-semibold text-xs sm:text-sm hover:bg-gold hover:text-espresso transition cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>تحميل تطبيق الأندرويد (APK)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      {settings.trustItems && settings.trustItems.length > 0 && (
        <section className="border-b border-sand bg-cream/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {settings.trustItems.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3.5 p-4 rounded-2xl bg-ivory/80 border border-sand/80"
              >
                <div className="w-10 h-10 rounded-xl bg-espresso flex items-center justify-center shrink-0">
                  {renderTrustIcon(item.icon)}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-espresso">{item.title}</h3>
                  <p className="text-xs text-muted mt-0.5 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collection Section */}
      <section
        id="collection"
        className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="space-y-2 max-w-2xl">
            <span className="font-display text-xs tracking-[0.22em] uppercase text-gold font-bold">
              {settings.collectionEyebrow}
            </span>
            <h2 className="font-editorial text-3xl sm:text-5xl font-bold text-espresso">
              {settings.collectionTitle}
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {settings.collectionSubtitle}
            </p>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <div className="relative col-span-2 sm:flex-initial sm:min-w-[220px]">
              <Search className="w-4 h-4 text-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم العطر أو النوتة..."
                className="w-full rounded-full border border-sand bg-cream/70 pr-10 pl-4 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-gold"
              />
            </div>

            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value)}
              className="w-full sm:w-auto rounded-full border border-sand bg-cream/70 px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-espresso focus:outline-none focus:border-gold cursor-pointer"
              aria-label="تصفية حسب الفئة"
            >
              <option value="الكل">جميع الفئات</option>
              {settings.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative flex items-center w-full sm:w-auto">
              <SlidersHorizontal className="w-3.5 h-3.5 text-muted absolute right-3.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
                }
                className="w-full sm:w-auto rounded-full border border-sand bg-cream/70 pr-9 pl-3.5 py-2.5 text-xs sm:text-sm font-semibold text-espresso focus:outline-none focus:border-gold cursor-pointer"
                aria-label="ترتيب العطور"
              >
                <option value="featured">الترتيب الموصى به</option>
                <option value="price-asc">السعر: من الأقل</option>
                <option value="price-desc">السعر: من الأعلى</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mood Tabs */}
        <div
          className="flex flex-wrap items-center gap-2.5 mb-10"
          role="tablist"
          aria-label="تصفية العطور حسب المزاج"
        >
          {['الكل', ...settings.moods].map((mood) => {
            const active = activeMood === mood;
            return (
              <button
                key={mood}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveMood(mood)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-espresso text-ivory shadow-md'
                    : 'bg-cream text-charcoal border border-sand hover:border-gold'
                }`}
              >
                {mood === 'الكل' ? 'كل الأمزجة' : `مزاج ${mood}`}
              </button>
            );
          })}
        </div>

        {/* Catalog Grid */}
        {filteredPerfumes.length === 0 ? (
          <div className="rounded-3xl border border-sand bg-cream/40 p-12 text-center space-y-3">
            <p className="font-editorial text-2xl font-bold text-espresso">
              لا توجد عطور مطابقة لبحثك
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveMood('الكل');
                setActiveCategory('الكل');
                setSearchQuery('');
              }}
              className="px-5 py-2 rounded-full bg-espresso text-ivory text-xs font-bold cursor-pointer"
            >
              عرض جميع العطور
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredPerfumes.map((perfume) => {
              const size = getSelectedSize(perfume);
              const price = size === '30ml' ? perfume.price30ml : perfume.price50ml;
              const oldPrice = size === '30ml' ? perfume.oldPrice30ml : perfume.oldPrice50ml;

              return (
                <article
                  key={perfume.id}
                  className="group rounded-3xl bg-cream/60 border border-sand hover:border-gold/85 p-5 flex flex-col justify-between transition duration-300 shadow-sm hover:shadow-xl"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-3 py-1 rounded-full bg-espresso text-goldLight text-xs font-bold">
                        {perfume.mood}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {perfume.isBestseller && (
                          <span className="px-2.5 py-1 rounded-full bg-velvet text-ivory text-[11px] font-bold">
                            الأكثر مبيعاً
                          </span>
                        )}
                        {!perfume.inStock && (
                          <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                            نفذت الكمية
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Visual Frame */}
                    <div
                      onClick={() => setSelectedPerfume(perfume)}
                      className="relative aspect-square w-full rounded-2xl overflow-hidden bg-espresso mb-4 cursor-pointer border border-sand/60"
                    >
                      <img
                        src={perfume.imageUrl || '/images/hero-noir.jpg'}
                        alt={perfume.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-espresso/80 via-espresso/20 to-transparent flex items-center justify-between opacity-95">
                        <span className="text-[11px] font-medium text-ivory/90">
                          {perfume.concentration}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-goldLight font-bold">
                          <Eye className="w-3.5 h-3.5" />
                          <span>تفاصيل العطر</span>
                        </span>
                      </div>
                    </div>

                    {/* Title & Price */}
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <h3 className="font-editorial text-2xl font-bold text-espresso leading-snug">
                          {perfume.name}
                        </h3>
                        {perfume.englishName && (
                          <p className="font-display text-[11px] tracking-wider uppercase text-muted">
                            {perfume.englishName}
                          </p>
                        )}
                      </div>
                      <div className="text-left shrink-0">
                        <span className="text-lg font-extrabold text-espresso block">
                          {price.toLocaleString('ar-EG')} {settings.currency}
                        </span>
                        {oldPrice && (
                          <span className="text-xs line-through text-muted block">
                            {oldPrice.toLocaleString('ar-EG')} {settings.currency}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-muted mb-3">{perfume.tagline}</p>

                    {/* Interactive 30ml / 50ml Switcher */}
                    <div className="grid grid-cols-2 gap-2 mb-4">
                      {perfume.available30ml && (
                        <button
                          type="button"
                          onClick={() =>
                            setCardSizes((prev) => ({ ...prev, [perfume.id]: '30ml' }))
                          }
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                            size === '30ml'
                              ? 'bg-espresso text-ivory border-espresso'
                              : 'bg-ivory text-espresso border-sand hover:border-gold'
                          }`}
                        >
                          <span>30 مل</span>
                          <span className="opacity-85">
                            {perfume.price30ml.toLocaleString('ar-EG')}
                          </span>
                        </button>
                      )}
                      {perfume.available50ml && (
                        <button
                          type="button"
                          onClick={() =>
                            setCardSizes((prev) => ({ ...prev, [perfume.id]: '50ml' }))
                          }
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                            size === '50ml'
                              ? 'bg-espresso text-ivory border-espresso'
                              : 'bg-ivory text-espresso border-sand hover:border-gold'
                          }`}
                        >
                          <span>50 مل</span>
                          <span className="opacity-85">
                            {perfume.price50ml.toLocaleString('ar-EG')}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Scent Notes Preview */}
                    <div className="text-xs text-charcoal/85 bg-ivory/85 rounded-2xl p-3 border border-sand/70 space-y-1 mb-4">
                      <p className="truncate">
                        <span className="font-bold text-espresso">الافتتاحية: </span>
                        {perfume.topNote}
                      </p>
                      <p className="truncate">
                        <span className="font-bold text-espresso">القلب: </span>
                        {perfume.heartNote}
                      </p>
                      <p className="truncate">
                        <span className="font-bold text-espresso">القاعدة: </span>
                        {perfume.baseNote}
                      </p>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedPerfume(perfume)}
                      className="py-2.5 px-3 rounded-full border border-espresso/25 text-espresso text-xs sm:text-sm font-bold hover:bg-ivory transition cursor-pointer"
                    >
                      معاينة سريعة
                    </button>
                    <button
                      type="button"
                      disabled={!perfume.inStock}
                      onClick={() => handleAddToCart(perfume, size, 1)}
                      className="py-2.5 px-3 rounded-full bg-espresso text-ivory text-xs sm:text-sm font-bold hover:bg-charcoal transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {perfume.inStock ? 'أضف للحقيبة' : 'غير متوفر'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Bespoke / Custom Scent Request Section */}
      <CustomScentSection settings={settings} />

      {/* Order & Bespoke Scent Tracker */}
      <OrderTrackerSection currency={settings.currency} />

      {/* Velvet Packaging Showcase Section */}
      {settings.packagingEnabled && (
        <section
          id="packaging"
          className="py-16 sm:py-24 bg-espresso text-ivory relative overflow-hidden"
        >
          <div className="pointer-events-none absolute top-0 right-0 w-96 h-96 rounded-full bg-velvet/35 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-0 w-80 h-80 rounded-full bg-gold/10 blur-3xl" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-velvet/80 border border-gold/40 text-goldLight text-xs font-bold tracking-wider">
                <Gift className="w-3.5 h-3.5" />
                <span>{settings.packagingBadge}</span>
              </span>

              <h2 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight text-ivory">
                {settings.packagingTitle}
              </h2>

              <p className="text-ivory/80 text-sm sm:text-base leading-relaxed">
                {settings.packagingDescription}
              </p>

              <ul className="space-y-3 pt-1">
                {settings.packagingBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-ivory/90">
                    <span className="w-5 h-5 rounded-full bg-gold/20 border border-gold/50 text-goldLight flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <a
                  href="#collection"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gold text-espresso font-extrabold text-sm hover:bg-goldLight transition shadow-lg"
                >
                  <span>{settings.packagingCta}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-3xl overflow-hidden border border-gold/40 shadow-2xl bg-charcoal p-3">
                <div className="aspect-[4/3] sm:aspect-[5/4] w-full rounded-2xl overflow-hidden">
                  <img
                    src={settings.packagingImageUrl || '/images/velvet-edition.jpg'}
                    alt={settings.packagingTitle}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Brand Standards / Story Section */}
      <section id="story" className="py-16 sm:py-24 bg-cream border-y border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="font-display text-xs tracking-[0.2em] uppercase text-gold font-bold">
              {settings.storyEyebrow}
            </span>
            <h2 className="font-editorial text-3xl sm:text-5xl font-bold text-espresso leading-tight">
              {settings.storyTitle}
            </h2>
            <p className="text-muted text-sm sm:text-base leading-relaxed">
              {settings.storySubtitle}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {settings.storyPillars.map((pillar, i) => (
              <div
                key={i}
                className="rounded-3xl bg-ivory p-6 border border-sand shadow-sm hover:border-gold/70 transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-espresso text-gold flex items-center justify-center mb-4 font-editorial text-xl font-bold">
                  {pillar.number}
                </div>
                <h3 className="font-bold text-espresso text-base mb-1.5">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {settings.testimonialsEnabled && settings.testimonials.length > 0 && (
        <section
          id="testimonials"
          className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <span className="font-display text-xs tracking-[0.2em] uppercase text-gold font-bold">
              REVIEWS
            </span>
            <h2 className="font-editorial text-3xl sm:text-5xl font-bold text-espresso">
              {settings.testimonialsTitle}
            </h2>
            <p className="text-sm sm:text-base text-muted">
              {settings.testimonialsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {settings.testimonials.map((rev) => (
              <div
                key={rev.id}
                className="rounded-3xl bg-cream/65 border border-sand p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {rev.imageUrl && (
                    <div className="w-full aspect-[16/10] rounded-2xl overflow-hidden border border-sand bg-ivory">
                      <img
                        src={rev.imageUrl}
                        alt={rev.perfumeName || rev.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.max(1, Math.min(5, rev.rating)) }).map(
                      (_, idx) => (
                        <Star
                          key={idx}
                          className="w-4 h-4 fill-gold text-gold"
                        />
                      )
                    )}
                  </div>
                  <p className="text-sm text-charcoal leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-sand/70 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-espresso">{rev.name}</p>
                    <p className="text-muted">{rev.city}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-ivory border border-sand text-[11px] font-semibold text-espresso">
                    {rev.perfumeName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section */}
      {settings.faqEnabled && settings.faqs.length > 0 && (
        <section id="faq" className="py-16 sm:py-20 bg-cream/60 border-t border-sand">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 space-y-2">
              <span className="font-display text-xs tracking-[0.2em] uppercase text-gold font-bold">
                FAQ
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-espresso">
                {settings.faqTitle}
              </h2>
              <p className="text-sm text-muted">{settings.faqSubtitle}</p>
            </div>

            <div className="space-y-3">
              {settings.faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl bg-ivory border border-sand overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-right font-bold text-sm sm:text-base text-espresso cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-gold shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-muted leading-relaxed border-t border-sand/60 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-espresso text-ivory pt-14 pb-8 border-t border-gold/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-ivory/10">
          <div className="space-y-3">
            <span className="font-display text-2xl font-bold text-goldLight block">
              {settings.brandName}
            </span>
            <p className="text-xs text-gold font-bold">{settings.brandTagline}</p>
            <p className="text-xs sm:text-sm text-ivory/75 leading-relaxed">
              {settings.footerAbout}
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-bold text-goldLight mb-3">روابط سريعة</h3>
            <ul className="space-y-2 text-ivory/80 text-xs sm:text-sm">
              <li>
                <a href="#collection" className="hover:text-goldLight transition">
                  التشكيلة الكاملة
                </a>
              </li>
              {settings.packagingEnabled && (
                <li>
                  <a href="#packaging" className="hover:text-goldLight transition">
                    التغليف المخملي
                  </a>
                </li>
              )}
              <li>
                <a href="#story" className="hover:text-goldLight transition">
                  معايير الجودة
                </a>
              </li>
              {settings.customRequestEnabled && (
                <li>
                  <a href="#custom-scent" className="hover:text-goldLight transition">
                    اطلب عطرك الخاص
                  </a>
                </li>
              )}
              <li>
                <a href="#track-order" className="hover:text-goldLight transition">
                  تتبع طلبك
                </a>
              </li>
              {settings.appEnabled && (
                <li>
                  <button
                    type="button"
                    onClick={() => setAppModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-goldLight hover:underline cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>تطبيق الأندرويد (v{settings.appVersion})</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="font-bold text-goldLight mb-3">التواصل والطلبات</h3>
            <p className="text-xs text-ivory/75">{settings.cityAddress}</p>
            <p dir="ltr" className="font-mono text-goldLight text-sm text-right">
              {settings.contactPhone}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold text-espresso text-xs font-extrabold hover:bg-goldLight transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>طلب عبر واتساب</span>
              </a>
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-full border border-gold/40 text-xs text-goldLight hover:bg-gold/15 transition"
                >
                  Instagram
                </a>
              )}
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-full border border-gold/40 text-xs text-goldLight hover:bg-gold/15 transition"
                >
                  Facebook
                </a>
              )}
              {settings.tiktokUrl && (
                <a
                  href={settings.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-full border border-gold/40 text-xs text-goldLight hover:bg-gold/15 transition"
                >
                  TikTok
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ivory/60">
          <p>
            © {new Date().getFullYear()} {settings.footerCopyright}
          </p>
          <p>{settings.shippingNote}</p>
        </div>
      </footer>

      {/* Desktop Floating WhatsApp Button (hidden on mobile to avoid covering CTAs) */}
      <a
        href={whatsappDirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden sm:flex fixed bottom-5 left-5 z-40 w-13 h-13 rounded-full bg-[#1B7A43] text-white shadow-2xl items-center justify-center hover:scale-105 transition border-2 border-ivory"
        aria-label="تواصل عبر واتساب"
        title="تواصل عبر واتساب"
      >
        <MessageCircle className="w-6 h-6" />
      </a>

      {/* Mobile Luxury Bottom Navigation Bar */}
      <nav
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0A16]/95 backdrop-blur-md border-t border-gold/30 px-1.5 py-2 grid grid-cols-5 gap-1 text-[10px] font-bold text-ivory/80"
        aria-label="التنقل السريع"
      >
        <a
          href="#collection"
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl hover:text-goldLight"
        >
          <Sparkles className="w-4 h-4 text-gold" />
          <span>العطور</span>
        </a>
        <a
          href="#custom-scent"
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl hover:text-goldLight"
        >
          <Wand2 className="w-4 h-4 text-gold" />
          <span>عطر خاص</span>
        </a>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl hover:text-goldLight cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 text-gold" />
          <span>الحقيبة</span>
          {totalBagCount > 0 && (
            <span className="absolute top-0 left-2 min-w-4 h-4 px-1 rounded-full bg-gold text-espresso text-[10px] font-extrabold flex items-center justify-center">
              {totalBagCount}
            </span>
          )}
        </button>
        <a
          href="#track-order"
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl hover:text-goldLight"
        >
          <PackageCheck className="w-4 h-4 text-gold" />
          <span>تتبع</span>
        </a>
        <a
          href={whatsappDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-emerald-300"
        >
          <MessageCircle className="w-4 h-4" />
          <span>واتساب</span>
        </a>
      </nav>
      <div className="sm:hidden h-16 bg-[#0D0A16]" />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-2xl bg-espresso text-ivory border border-gold/45 shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-gold" />
          <span>{toast}</span>
        </div>
      )}

      {/* Quick View Modal */}
      <PerfumeModal
        perfume={selectedPerfume}
        currency={settings.currency}
        onClose={() => setSelectedPerfume(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      {/* Android App & Live Update Experience */}
      <AppExperience
        settings={settings}
        modalOpen={appModalOpen}
        onCloseModal={() => setAppModalOpen(false)}
      />
    </div>
  );
}
