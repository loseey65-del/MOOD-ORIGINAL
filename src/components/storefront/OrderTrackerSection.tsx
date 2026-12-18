'use client';

import { useState } from 'react';
import { Search, PackageCheck, Wand2, Loader2, Sparkles } from 'lucide-react';

interface TrackResult {
  type: 'order' | 'custom_request';
  code: string;
  status: string;
  customerName: string;
  subtotal?: number;
  adminNote?: string;
  createdAt: string;
  summary: string;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  new: { label: 'قيد المراجعة', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  confirmed: { label: 'تم التأكيد', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  shipping: { label: 'في الطريق للتوصيل', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  delivered: { label: 'تم التسليم بنجاح', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'ملغي', color: 'bg-red-100 text-red-800 border-red-200' },
  sourcing: { label: 'جاري تجهيز التركيبة الخاصة', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  ready: { label: 'العطر الخاص جاهز للتوصيل', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  contacted: { label: 'تم التواصل معك عبر واتساب', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  completed: { label: 'مكتمل', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  unavailable: { label: 'غير متاح حالياً', color: 'bg-red-100 text-red-800 border-red-200' },
};

export function OrderTrackerSection({ currency }: { currency: string }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackResult | null>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim();
    if (!cleaned) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`/api/track?code=${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as { result?: TrackResult; error?: string };
      if (!res.ok || !data.result) {
        setError(data.error || 'لم يتم العثور على طلب بهذا الكود');
      } else {
        setResult(data.result);
      }
    } catch {
      setError('حدث خطأ أثناء الاتصال، حاول مرة أخرى');
    } finally {
      setLoading(false);
    }
  }

  const st = result ? STATUS_LABELS[result.status] || STATUS_LABELS.new : null;

  return (
    <section
      id="track-order"
      className="py-12 sm:py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl bg-cream/80 border border-sand p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold uppercase tracking-wider">
              <PackageCheck className="w-4 h-4" />
              <span>ORDER & BESPOKE TRACKING</span>
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-espresso">
              تتبع طلبك أو عطرك الخاص
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              أدخل كود الطلب (مثل <span className="font-mono font-bold">MOOD-5285</span> أو{' '}
              <span className="font-mono font-bold">REQ-6765</span>) لمتابعة حالته لحظياً.
            </p>
          </div>
        </div>

        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              dir="ltr"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="MOOD-1234 / REQ-1234"
              className="w-full rounded-full border border-sand bg-ivory pr-11 pl-4 py-3 text-sm font-mono text-right focus:outline-none focus:border-gold"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3 rounded-full bg-espresso text-ivory text-sm font-bold hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-goldLight" />}
            <span>تتبع الآن</span>
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
            {error}
          </div>
        )}

        {result && st && (
          <div className="rounded-2xl bg-ivory border border-sand p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.type === 'custom_request' ? (
                  <Wand2 className="w-4 h-4 text-velvet" />
                ) : (
                  <PackageCheck className="w-4 h-4 text-gold" />
                )}
                <span className="font-mono font-extrabold text-sm text-espresso">
                  {result.code}
                </span>
                <span className="text-xs text-muted">• {result.customerName}</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${st.color}`}>
                {st.label}
              </span>
            </div>

            <p className="text-sm font-semibold text-espresso">{result.summary}</p>

            {typeof result.subtotal === 'number' && result.subtotal > 0 && (
              <p className="text-xs text-muted">
                الإجمالي: <strong className="text-espresso">{result.subtotal.toLocaleString('ar-EG')} {currency}</strong>
              </p>
            )}

            {result.adminNote && (
              <p className="text-xs bg-cream p-3 rounded-xl border border-sand text-espresso">
                <strong>ملاحظة الفريق:</strong> {result.adminNote}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
