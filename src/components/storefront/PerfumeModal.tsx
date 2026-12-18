'use client';

import { useState, useEffect } from 'react';
import { X, Sparkles, Clock, Wind, ShoppingBag, Check } from 'lucide-react';
import type { Perfume } from '@/lib/types';

interface PerfumeModalProps {
  perfume: Perfume | null;
  currency: string;
  onClose: () => void;
  onAddToCart: (perfume: Perfume, size: '30ml' | '50ml', qty: number) => void;
}

export function PerfumeModal({
  perfume,
  currency,
  onClose,
  onAddToCart,
}: PerfumeModalProps) {
  const [selectedSize, setSelectedSize] = useState<'30ml' | '50ml'>('50ml');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (perfume) {
      setSelectedSize(perfume.available50ml ? '50ml' : '30ml');
      setQty(1);
    }
  }, [perfume]);

  if (!perfume) return null;

  const activePrice = selectedSize === '30ml' ? perfume.price30ml : perfume.price50ml;
  const activeOldPrice = selectedSize === '30ml' ? perfume.oldPrice30ml : perfume.oldPrice50ml;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-espresso/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl rounded-3xl bg-ivory text-espresso border border-sand shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-ivory/90 backdrop-blur border border-sand flex items-center justify-center text-espresso hover:bg-espresso hover:text-ivory transition cursor-pointer shadow-sm"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Image Panel */}
          <div className="md:col-span-5 bg-gradient-to-b from-espresso via-charcoal to-espresso p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-gold/15 blur-3xl" />
            <div className="flex items-center justify-between gap-2 relative z-10 mb-4">
              <span className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-goldLight text-xs font-bold">
                {perfume.mood}
              </span>
              {perfume.isBestseller && (
                <span className="px-3 py-1 rounded-full bg-velvet text-ivory text-xs font-bold border border-gold/30">
                  الأكثر طلباً
                </span>
              )}
            </div>

            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden border border-gold/25 bg-charcoal/50 shadow-2xl">
              <img
                src={perfume.imageUrl || '/images/hero-noir.jpg'}
                alt={perfume.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-4 pt-4 border-t border-gold/20 flex items-center justify-between text-xs text-ivory/75">
              <span>{perfume.concentration || 'Extrait de Parfum'}</span>
              <span className="font-display tracking-widest text-goldLight">MOOD</span>
            </div>
          </div>

          {/* Details Panel */}
          <div className="md:col-span-7 p-6 sm:p-8 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-1">
                  <span>{perfume.category}</span>
                  {perfume.englishName && (
                    <>
                      <span>•</span>
                      <span className="font-display tracking-wider uppercase text-espresso/75">
                        {perfume.englishName}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-espresso">
                  {perfume.name}
                </h2>
                {perfume.tagline && (
                  <p className="text-sm font-medium text-gold mt-1">{perfume.tagline}</p>
                )}
              </div>

              <p className="text-sm text-muted leading-relaxed">{perfume.description}</p>

              {/* Performance Indicators */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-cream/80 border border-sand p-3 text-center">
                  <Sparkles className="w-4 h-4 text-gold mx-auto mb-1" />
                  <p className="text-[11px] text-muted">التركيز</p>
                  <p className="text-xs font-bold text-espresso truncate">
                    {perfume.concentration || 'عالي التركيز'}
                  </p>
                </div>
                <div className="rounded-2xl bg-cream/80 border border-sand p-3 text-center">
                  <Clock className="w-4 h-4 text-gold mx-auto mb-1" />
                  <p className="text-[11px] text-muted">الثبات</p>
                  <p className="text-xs font-bold text-espresso truncate">
                    {perfume.longevity || '10 - 12 ساعة'}
                  </p>
                </div>
                <div className="rounded-2xl bg-cream/80 border border-sand p-3 text-center">
                  <Wind className="w-4 h-4 text-gold mx-auto mb-1" />
                  <p className="text-[11px] text-muted">الفوحان</p>
                  <p className="text-xs font-bold text-espresso truncate">
                    {perfume.sillage || 'قوي ومتوازن'}
                  </p>
                </div>
              </div>

              {/* Scent Pyramid */}
              <div className="rounded-2xl bg-cream border border-sand p-4 space-y-2.5">
                <p className="text-xs font-bold text-espresso tracking-wide uppercase">
                  الهرم العطري
                </p>
                <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-bold text-espresso shrink-0">الافتتاحية</span>
                  <span className="text-muted text-left">{perfume.topNote}</span>
                </div>
                <div className="border-t border-sand/70 pt-2 flex items-start justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-bold text-espresso shrink-0">قلب العطر</span>
                  <span className="text-muted text-left">{perfume.heartNote}</span>
                </div>
                <div className="border-t border-sand/70 pt-2 flex items-start justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-bold text-espresso shrink-0">القاعدة</span>
                  <span className="text-muted text-left">{perfume.baseNote}</span>
                </div>
              </div>

              {/* Size Selector (30ml & 50ml) */}
              <div>
                <p className="text-xs font-bold text-espresso mb-2">اختر حجم العبوة</p>
                <div className="grid grid-cols-2 gap-3">
                  {perfume.available30ml && (
                    <button
                      type="button"
                      onClick={() => setSelectedSize('30ml')}
                      className={`p-3.5 rounded-2xl border text-right transition cursor-pointer relative ${
                        selectedSize === '30ml'
                          ? 'border-espresso bg-espresso text-ivory shadow-md'
                          : 'border-sand bg-cream/60 text-espresso hover:border-gold'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">30 مل</span>
                        {selectedSize === '30ml' && <Check className="w-4 h-4 text-goldLight" />}
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-extrabold text-base">
                          {perfume.price30ml.toLocaleString('ar-EG')} {currency}
                        </span>
                        {perfume.oldPrice30ml && (
                          <span className="text-xs line-through opacity-60">
                            {perfume.oldPrice30ml.toLocaleString('ar-EG')}
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] mt-0.5 ${selectedSize === '30ml' ? 'text-ivory/75' : 'text-muted'}`}>
                        حجم عملي يومي وسفر
                      </p>
                    </button>
                  )}

                  {perfume.available50ml && (
                    <button
                      type="button"
                      onClick={() => setSelectedSize('50ml')}
                      className={`p-3.5 rounded-2xl border text-right transition cursor-pointer relative ${
                        selectedSize === '50ml'
                          ? 'border-espresso bg-espresso text-ivory shadow-md'
                          : 'border-sand bg-cream/60 text-espresso hover:border-gold'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">50 مل</span>
                        {selectedSize === '50ml' && <Check className="w-4 h-4 text-goldLight" />}
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-extrabold text-base">
                          {perfume.price50ml.toLocaleString('ar-EG')} {currency}
                        </span>
                        {perfume.oldPrice50ml && (
                          <span className="text-xs line-through opacity-60">
                            {perfume.oldPrice50ml.toLocaleString('ar-EG')}
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] mt-0.5 ${selectedSize === '50ml' ? 'text-ivory/75' : 'text-muted'}`}>
                        الحجم الملكي للاقتناء والإهداء
                      </p>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-sand flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-sand bg-cream px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-full hover:bg-ivory font-bold text-base cursor-pointer"
                >
                  -
                </button>
                <span className="w-8 text-center font-bold text-sm">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="w-8 h-8 rounded-full hover:bg-ivory font-bold text-base cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={!perfume.inStock}
                onClick={() => {
                  onAddToCart(perfume, selectedSize, qty);
                  onClose();
                }}
                className="flex-1 py-3.5 px-6 rounded-full bg-espresso text-ivory font-bold text-sm hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                <ShoppingBag className="w-4 h-4 text-goldLight" />
                <span>
                  {perfume.inStock
                    ? `أضف للحقيبة — ${(activePrice * qty).toLocaleString('ar-EG')} ${currency}`
                    : 'غير متوفر حالياً'}
                </span>
                {activeOldPrice && perfume.inStock && (
                  <span className="text-xs line-through text-ivory/60 mr-1">
                    {(activeOldPrice * qty).toLocaleString('ar-EG')}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
