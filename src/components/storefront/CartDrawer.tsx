'use client';

import { useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Gift,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import type { CartItem, SiteSettings } from '@/lib/types';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  settings: SiteSettings;
  onClose: () => void;
  onUpdateQty: (perfumeId: string, size: '30ml' | '50ml', delta: number) => void;
  onRemoveItem: (perfumeId: string, size: '30ml' | '50ml') => void;
  onClearCart: () => void;
}

const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الشرقية',
  'الدقهلية',
  'المنوفية',
  'الغربية',
  'البحيرة',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مرسى مطروح',
  'أخرى',
];

export function CartDrawer({
  isOpen,
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('القاهرة');
  const [customerAddress, setCustomerAddress] = useState('');
  const [giftBoxRequested, setGiftBoxRequested] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastOrderInfo, setLastOrderInfo] = useState<{
    orderCode: string;
    whatsappUrl: string;
  } | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setLastOrderInfo(null);
    }
    onClose();
  };

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerCity,
          customerAddress,
          giftBoxRequested,
          giftNote,
          items: items.map((i) => ({
            perfumeId: i.perfumeId,
            size: i.size,
            qty: i.qty,
          })),
        }),
      });

      const data = (await res.json()) as {
        order?: { orderCode: string; subtotal: number };
        error?: string;
      };

      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'تعذر تسجيل الطلب، حاول مرة أخرى');
        setSubmitting(false);
        return;
      }

      const lines = [
        settings.whatsappGreeting || `مرحباً ${settings.brandName}، أرغب في تأكيد الطلب التالي:`,
        `رقم الطلب: *${data.order.orderCode}*`,
        '',
        '📦 *تفاصيل العطور:*',
        ...items.map(
          (item, idx) =>
            `${idx + 1}. ${item.name} (${item.sizeLabel}) × ${item.qty} = ${(
              item.unitPrice * item.qty
            ).toLocaleString('ar-EG')} ${settings.currency}`
        ),
        '',
        `💰 *الإجمالي:* ${subtotal.toLocaleString('ar-EG')} ${settings.currency}`,
      ];

      if (giftBoxRequested) {
        lines.push('🎁 *تغليف هدية:* مطلوب الصندوق المخملي الفاخر');
      }
      if (giftNote.trim()) {
        lines.push(`💌 *ملاحظة الإهداء:* ${giftNote.trim()}`);
      }

      lines.push('');
      lines.push('👤 *بيانات العميل:*');
      lines.push(`الاسم: ${customerName.trim()}`);
      lines.push(`الهاتف: ${customerPhone.trim()}`);
      lines.push(`المحافظة: ${customerCity}`);
      if (customerAddress.trim()) {
        lines.push(`العنوان: ${customerAddress.trim()}`);
      }

      const phone = (settings.whatsappNumber || '201000000000').replace(/\D/g, '');
      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;

      setLastOrderInfo({ orderCode: data.order.orderCode, whatsappUrl });
      setStep('success');
      onClearCart();
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setErrorMsg('حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-espresso/70 backdrop-blur-xs flex justify-start"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <aside
        className="w-full max-w-md h-full bg-ivory text-espresso shadow-2xl border-r border-sand flex flex-col"
        aria-label="حقيبة التسوق"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-sand bg-cream/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-gold" />
            <div>
              <h2 className="font-editorial text-2xl font-bold text-espresso leading-none">
                {step === 'cart' && 'حقيبة التسوق'}
                {step === 'checkout' && 'بيانات التوصيل'}
                {step === 'success' && 'تم تسجيل طلبك'}
              </h2>
              <p className="text-[11px] text-muted mt-0.5">{settings.brandName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-ivory border border-sand flex items-center justify-center hover:bg-espresso hover:text-ivory transition cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {step === 'success' && lastOrderInfo ? (
            <div className="py-10 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-gold tracking-widest uppercase">
                  {settings.brandTagline}
                </p>
                <h3 className="font-editorial text-3xl font-bold text-espresso">
                  شكراً لثقتك في {settings.brandName}
                </h3>
                <p className="text-sm text-muted">
                  رقم طلبك المرجعي:{' '}
                  <span className="font-mono font-bold text-espresso bg-cream px-2.5 py-1 rounded-lg border border-sand">
                    {lastOrderInfo.orderCode}
                  </span>
                </p>
              </div>
              <p className="text-xs text-muted leading-relaxed bg-cream/70 p-4 rounded-2xl border border-sand">
                {settings.shippingNote}
              </p>
              <a
                href={lastOrderInfo.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-full bg-[#1B7A43] text-white font-bold text-sm hover:opacity-95 transition flex items-center justify-center gap-2 shadow-lg"
              >
                <MessageCircle className="w-4 h-4" />
                <span>فتح محادثة واتساب لتأكيد الطلب</span>
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="text-xs font-semibold text-muted underline cursor-pointer"
              >
                العودة للمتجر
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-cream border border-sand flex items-center justify-center text-gold">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div>
                <p className="font-editorial text-2xl font-bold text-espresso">الحقيبة فارغة</p>
                <p className="text-xs text-muted mt-1">
                  اختر عطرك المفضل بحجم 30 مل أو 50 مل لإضافته هنا.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-full bg-espresso text-ivory text-xs font-bold cursor-pointer"
              >
                تصفح العطور
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={`${item.perfumeId}-${item.size}`}
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-cream/70 border border-sand"
                >
                  <img
                    src={item.imageUrl || '/images/hero-noir.jpg'}
                    alt={item.name}
                    className="w-16 h-20 rounded-xl object-cover border border-sand shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-editorial text-lg font-bold text-espresso truncate">
                        {item.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.perfumeId, item.size)}
                        className="text-muted hover:text-red-700 transition cursor-pointer"
                        aria-label="إزالة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-muted">
                      الحجم: <strong className="text-espresso">{item.sizeLabel}</strong> •{' '}
                      {item.unitPrice.toLocaleString('ar-EG')} {settings.currency}
                    </p>
                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.perfumeId, item.size, -1)}
                          className="w-7 h-7 rounded-full bg-ivory border border-sand font-bold text-sm hover:bg-espresso hover:text-ivory transition cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-sm font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.perfumeId, item.size, 1)}
                          className="w-7 h-7 rounded-full bg-ivory border border-sand font-bold text-sm hover:bg-espresso hover:text-ivory transition cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-espresso">
                        {(item.unitPrice * item.qty).toLocaleString('ar-EG')} {settings.currency}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Velvet Gift Option */}
              {settings.enableGiftNote && (
                <div className="rounded-2xl border border-gold/40 bg-gradient-to-br from-cream to-ivory p-4 space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={giftBoxRequested}
                      onChange={(e) => setGiftBoxRequested(e.target.checked)}
                      className="w-4 h-4 accent-espresso rounded"
                    />
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-espresso">
                      <Gift className="w-4 h-4 text-velvet" />
                      <span>تجهيز كهدية بالصندوق المخملي الفاخر</span>
                    </div>
                  </label>
                  {giftBoxRequested && (
                    <textarea
                      rows={2}
                      value={giftNote}
                      onChange={(e) => setGiftNote(e.target.value)}
                      placeholder="اكتب عبارة الإهداء التي ترغب بإرفاقها مع الطلب..."
                      className="w-full rounded-xl border border-sand bg-ivory px-3 py-2 text-xs focus:outline-none focus:border-gold"
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <form id="checkoutForm" onSubmit={handleSubmitOrder} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-espresso cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>الرجوع لمراجعة المنتجات</span>
              </button>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-espresso mb-1.5">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: أحمد محمد"
                  className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-espresso mb-1.5">
                  رقم الهاتف / واتساب *
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm text-right focus:outline-none focus:border-gold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-espresso mb-1.5">المحافظة *</label>
                <select
                  value={customerCity}
                  onChange={(e) => setCustomerCity(e.target.value)}
                  className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                >
                  {EGYPT_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-espresso mb-1.5">
                  العنوان التفصيلي / المنطقة
                </label>
                <textarea
                  rows={2}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="الشارع، رقم العمارة، أقرب معلم..."
                  className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                />
              </div>

              <div className="rounded-2xl bg-cream p-3.5 border border-sand text-xs text-muted space-y-1">
                <p className="font-bold text-espresso">ملخص الطلب</p>
                <p>عدد العبوات: {items.reduce((s, i) => s + i.qty, 0)}</p>
                <p>{settings.deliveryFeeText}</p>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && step !== 'success' && (
          <div className="p-5 sm:p-6 border-t border-sand bg-cream/85 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">الإجمالي</span>
              <span className="text-xl font-extrabold text-espresso">
                {subtotal.toLocaleString('ar-EG')} {settings.currency}
              </span>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 px-5 rounded-full bg-espresso text-ivory font-bold text-sm hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <span>متابعة لإدخال بيانات التوصيل</span>
              </button>
            ) : (
              <button
                type="submit"
                form="checkoutForm"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-full bg-espresso text-ivory font-bold text-sm hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-lg"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري تسجيل الطلب...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4 text-goldLight" />
                    <span>تأكيد وإرسال عبر واتساب</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
