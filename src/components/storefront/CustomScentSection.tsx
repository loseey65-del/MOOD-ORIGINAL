'use client';

import { useState } from 'react';
import {
  Sparkles,
  Wand2,
  CheckCircle2,
  MessageCircle,
  Gift,
  Loader2,
} from 'lucide-react';
import type { SiteSettings } from '@/lib/types';

interface CustomScentSectionProps {
  settings: SiteSettings;
}

const EGYPT_CITIES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الشرقية',
  'الدقهلية',
  'المنوفية',
  'الغربية',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'أسيوط',
  'المنيا',
  'سوهاج',
  'الأقصر',
  'أسوان',
  'محافظة أخرى',
];

export function CustomScentSection({ settings }: CustomScentSectionProps) {
  const [scentName, setScentName] = useState('');
  const [inspirationBrand, setInspirationBrand] = useState('');
  const [scentNotes, setScentNotes] = useState('');
  const [moodPreference, setMoodPreference] = useState(
    settings.moods?.[0] || 'مسائي'
  );
  const [preferredSize, setPreferredSize] = useState<'30ml' | '50ml' | 'both'>('50ml');
  const [giftBoxRequested, setGiftBoxRequested] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCity, setCustomerCity] = useState('القاهرة');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{
    requestCode: string;
    whatsappUrl: string;
  } | null>(null);

  if (!settings.customRequestEnabled) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/custom-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scentName,
          inspirationBrand,
          scentNotes,
          moodPreference,
          preferredSize,
          giftBoxRequested,
          customerName,
          customerPhone,
          customerCity,
          notes,
        }),
      });

      const data = (await res.json()) as {
        request?: { requestCode: string };
        error?: string;
      };

      if (!res.ok || !data.request) {
        setErrorMsg(data.error || 'تعذر إرسال الطلب، يرجى المحاولة مرة أخرى');
        setSubmitting(false);
        return;
      }

      const sizeText =
        preferredSize === '30ml'
          ? '30 مل'
          : preferredSize === '50ml'
          ? '50 مل'
          : '30 مل + 50 مل';

      const lines = [
        `مرحباً ${settings.brandName}، قمت بتسجيل طلب *عطر خاص غير معروض*:`,
        `رقم الطلب: *${data.request.requestCode}*`,
        `العطر / الرائحة المطلوبة: ${scentName.trim()}`,
        inspirationBrand.trim() ? `عطر شبيه / دار عالمية: ${inspirationBrand.trim()}` : '',
        scentNotes.trim() ? `النوتات المفضلة: ${scentNotes.trim()}` : '',
        `المزاج: ${moodPreference} • الحجم: ${sizeText}`,
        giftBoxRequested ? '🎁 مطلوب التغليف بالصندوق المخملي الفاخر' : '',
        '',
        `الاسم: ${customerName.trim()}`,
        `الهاتف: ${customerPhone.trim()}`,
        `المحافظة: ${customerCity}`,
        notes.trim() ? `ملاحظات: ${notes.trim()}` : '',
      ].filter(Boolean);

      const waNum = (settings.whatsappNumber || '201000000000').replace(/\D/g, '');
      const whatsappUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(lines.join('\n'))}`;

      setSubmittedInfo({
        requestCode: data.request.requestCode,
        whatsappUrl,
      });

      setScentName('');
      setInspirationBrand('');
      setScentNotes('');
      setNotes('');
    } catch {
      setErrorMsg('حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="custom-scent"
      className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-[2rem] bg-gradient-to-br from-espresso via-charcoal to-espresso text-ivory border border-gold/40 shadow-2xl overflow-hidden relative">
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-velvet/30 blur-3xl" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 p-6 sm:p-10 lg:p-12 relative z-10 items-center">
          {/* Editorial Intro */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold/15 border border-gold/40 text-goldLight text-xs font-bold tracking-wider">
              <Wand2 className="w-3.5 h-3.5" />
              <span>{settings.customRequestBadge}</span>
            </span>

            <h2 className="font-editorial text-3xl sm:text-5xl font-bold leading-tight text-ivory">
              {settings.customRequestTitle}
            </h2>

            <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
              {settings.customRequestSubtitle}
            </p>

            <div className="rounded-2xl bg-ivory/5 border border-gold/25 p-4 space-y-2.5 text-xs sm:text-sm text-ivory/85">
              <p className="flex items-center gap-2 font-bold text-goldLight">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>كيف تعمل خدمة العطر الخاص؟</span>
              </p>
              <p>١. تكتب اسم العطر أو توصف النوتات التي تحبها وتختار 30 مل أو 50 مل.</p>
              <p>٢. يصل طلبك فوراً لإدارة MOOD برقم مرجعي خاص بك.</p>
              <p>٣. نجهز التركيبة بأعلى نقاء ونتواصل معك عبر واتساب لتأكيد السعر والشحن.</p>
            </div>
          </div>

          {/* Form / Success Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-ivory text-espresso p-6 sm:p-8 border border-gold/40 shadow-xl">
              {submittedInfo ? (
                <div className="py-8 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gold tracking-widest uppercase">
                      {settings.brandName}
                    </p>
                    <h3 className="font-editorial text-3xl font-bold text-espresso">
                      تم استلام طلب عطرك الخاص بنجاح
                    </h3>
                    <p className="text-sm text-muted">
                      رقم طلبك المرجعي:{' '}
                      <span className="font-mono font-extrabold text-espresso bg-cream px-3 py-1 rounded-lg border border-sand">
                        {submittedInfo.requestCode}
                      </span>
                    </p>
                  </div>
                  <p className="text-xs sm:text-sm text-muted bg-cream/70 p-4 rounded-2xl border border-sand leading-relaxed">
                    وصل طلبك الآن إلى فريق <strong>{settings.brandName}</strong>. بمجرد تجهيز
                    التركيبة الخاصة بك سنتواصل معك مباشرة على رقم الواتساب الذي سجلته لتأكيد
                    التفاصيل والشحن.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={submittedInfo.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1B7A43] text-white text-xs sm:text-sm font-bold hover:opacity-95 transition shadow-md"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>متابعة الطلب فوراً عبر واتساب</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedInfo(null)}
                      className="px-5 py-3 rounded-full border border-sand text-xs font-bold text-espresso hover:bg-cream cursor-pointer"
                    >
                      إرسال طلب آخر
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        اسم العطر أو الوصف المطلوب *
                      </label>
                      <input
                        type="text"
                        required
                        value={scentName}
                        onChange={(e) => setScentName(e.target.value)}
                        placeholder="مثال: عطر عود مع فانيليا أو اسم عطر معين"
                        className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        عطر عالمي شبيه (إن وجد)
                      </label>
                      <input
                        type="text"
                        value={inspirationBrand}
                        onChange={(e) => setInspirationBrand(e.target.value)}
                        placeholder="اختياري — مثال: Dior Sauvage / Baccarat"
                        className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-espresso mb-1">
                      النوتات أو الإحساس الذي تفضله في الرائحة
                    </label>
                    <input
                      type="text"
                      value={scentNotes}
                      onChange={(e) => setScentNotes(e.target.value)}
                      placeholder="مثال: خشبي دافئ، فانيليا، ورد ناعم، مسك، حمضي منعش..."
                      className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        المزاج المفضل
                      </label>
                      <select
                        value={moodPreference}
                        onChange={(e) => setMoodPreference(e.target.value)}
                        className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                      >
                        {[...settings.moods, 'شرقي فاخر', 'فرنسي ناعم'].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        الحجم المطلوب
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { val: '30ml', label: '30 مل' },
                          { val: '50ml', label: '50 مل' },
                          { val: 'both', label: 'كلاهما' },
                        ].map((s) => (
                          <button
                            key={s.val}
                            type="button"
                            onClick={() =>
                              setPreferredSize(s.val as '30ml' | '50ml' | 'both')
                            }
                            className={`py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                              preferredSize === s.val
                                ? 'bg-espresso text-ivory border-espresso'
                                : 'bg-cream/60 text-espresso border-sand hover:border-gold'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        اسمك *
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="الاسم الكامل"
                        className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-espresso mb-1">
                        رقم الواتساب / الهاتف *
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
                      <label className="block text-xs font-bold text-espresso mb-1">
                        المحافظة
                      </label>
                      <select
                        value={customerCity}
                        onChange={(e) => setCustomerCity(e.target.value)}
                        className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2.5 text-sm focus:outline-none focus:border-gold"
                      >
                        {EGYPT_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-espresso cursor-pointer">
                      <input
                        type="checkbox"
                        checked={giftBoxRequested}
                        onChange={(e) => setGiftBoxRequested(e.target.checked)}
                        className="w-4 h-4 accent-espresso"
                      />
                      <Gift className="w-4 h-4 text-velvet" />
                      <span>أرغب في التغليف بالصندوق المخملي الفاخر</span>
                    </label>
                  </div>

                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أي ملاحظات إضافية عن التركيز أو موعد مناسب للتواصل..."
                    className="w-full rounded-2xl border border-sand bg-cream/60 px-4 py-2 text-xs sm:text-sm focus:outline-none focus:border-gold"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-6 rounded-full bg-espresso text-ivory font-extrabold text-sm hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري تسجيل طلبك الخاص...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4 text-goldLight" />
                        <span>{settings.customRequestCta}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
