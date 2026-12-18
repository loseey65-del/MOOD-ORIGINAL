'use client';

import { useState } from 'react';
import { Trash2, MessageCircle, Gift, Wand2, Save } from 'lucide-react';
import type { CustomRequestStatus, CustomScentRequest } from '@/lib/types';

interface CustomRequestsManagerProps {
  requests: CustomScentRequest[];
  brandName: string;
  onRefresh: () => Promise<void>;
}

const STATUS_MAP: Record<CustomRequestStatus, { label: string; badge: string }> = {
  new: { label: 'طلب جديد', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  sourcing: { label: 'جاري التجهيز', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  ready: { label: 'تم التوفير / جاهز', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  contacted: { label: 'تم التواصل', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  completed: { label: 'مكتمل', badge: 'bg-teal-100 text-teal-800 border-teal-200' },
  unavailable: { label: 'غير متاح حالياً', badge: 'bg-red-100 text-red-800 border-red-200' },
};

export function CustomRequestsManager({
  requests,
  brandName,
  onRefresh,
}: CustomRequestsManagerProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  async function handleStatusChange(id: string, status: CustomRequestStatus) {
    setBusyId(id);
    try {
      await fetch(`/api/custom-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveNote(reqItem: CustomScentRequest) {
    setBusyId(reqItem.id);
    try {
      const adminNote = noteDrafts[reqItem.id] ?? reqItem.adminNote;
      await fetch(`/api/custom-requests/${reqItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNote }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string, code: string) {
    if (!confirm(`حذف طلب العطر الخاص ${code} نهائياً؟`)) return;
    setBusyId(id);
    try {
      await fetch(`/api/custom-requests/${id}`, { method: 'DELETE' });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  const filtered =
    filterStatus === 'all'
      ? requests
      : requests.filter((r) => r.status === filterStatus);

  const newCount = requests.filter((r) => r.status === 'new').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">إجمالي طلبات العطور الخاصة</p>
          <p className="text-2xl font-extrabold text-espresso mt-1">{requests.length}</p>
        </div>
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">طلبات جديدة بانتظار التجهيز</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{newCount}</p>
        </div>
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">جاهزة أو تم التواصل مع أصحابها</p>
          <p className="text-2xl font-extrabold text-emerald-800 mt-1">
            {requests.filter((r) => r.status === 'ready' || r.status === 'contacted' || r.status === 'completed').length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'الكل' },
          { key: 'new', label: 'جديد' },
          { key: 'sourcing', label: 'جاري التجهيز' },
          { key: 'ready', label: 'تم التوفير' },
          { key: 'contacted', label: 'تم التواصل' },
          { key: 'completed', label: 'مكتمل' },
          { key: 'unavailable', label: 'غير متاح' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              filterStatus === tab.key
                ? 'bg-espresso text-ivory'
                : 'bg-ivory border border-sand text-espresso hover:border-gold'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-ivory border border-sand p-10 text-center space-y-2">
          <Wand2 className="w-8 h-8 text-gold mx-auto" />
          <p className="font-editorial text-2xl font-bold text-espresso">
            لا توجد طلبات عطور خاصة حالياً
          </p>
          <p className="text-xs text-muted">
            أي عميل يطلب رائحة غير معروضة في المتجر سيصل طلبه هنا ببياناته للتواصل معه.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((reqItem) => {
            const st = STATUS_MAP[reqItem.status] || STATUS_MAP.new;
            const phoneDigits = reqItem.customerPhone.replace(/\D/g, '');
            const waNum = phoneDigits.startsWith('0') ? `2${phoneDigits}` : phoneDigits;
            const sizeLabel =
              reqItem.preferredSize === '30ml'
                ? '30 مل'
                : reqItem.preferredSize === '50ml'
                ? '50 مل'
                : '30 مل و 50 مل';

            const currentNote = noteDrafts[reqItem.id] ?? reqItem.adminNote;
            const waMessage = [
              `أهلاً أ/ ${reqItem.customerName}، معك فريق *${brandName}* بخصوص طلب العطر الخاص (${reqItem.requestCode}).`,
              `بخصوص طلبك: *${reqItem.scentName}* (${sizeLabel})`,
              currentNote
                ? `التفاصيل: ${currentNote}`
                : 'يسعدنا إبلاغك بأن التركيبة جاهزة ويمكننا تأكيد الطلب والشحن معك الآن.',
            ].join('\n');

            const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(waMessage)}`;

            return (
              <div
                key={reqItem.id}
                className="rounded-3xl bg-ivory border border-sand p-5 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/70 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-extrabold text-sm bg-espresso text-goldLight px-3 py-1 rounded-full">
                      {reqItem.requestCode}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${st.badge}`}>
                      {st.label}
                    </span>
                    {reqItem.giftBoxRequested && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-velvet/10 text-velvet border border-velvet/25 text-xs font-bold">
                        <Gift className="w-3.5 h-3.5" />
                        <span>صندوق مخملي</span>
                      </span>
                    )}
                    <span className="text-xs text-muted">
                      {new Date(reqItem.createdAt).toLocaleString('ar-EG')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      disabled={busyId === reqItem.id}
                      value={reqItem.status}
                      onChange={(e) =>
                        handleStatusChange(reqItem.id, e.target.value as CustomRequestStatus)
                      }
                      className="rounded-xl border border-sand bg-cream px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <option value="new">طلب جديد</option>
                      <option value="sourcing">جاري التجهيز</option>
                      <option value="ready">تم التوفير / جاهز</option>
                      <option value="contacted">تم التواصل</option>
                      <option value="completed">مكتمل</option>
                      <option value="unavailable">غير متاح حالياً</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyId === reqItem.id}
                      onClick={() => handleDelete(reqItem.id, reqItem.requestCode)}
                      className="p-2 rounded-xl border border-sand text-muted hover:text-red-700 hover:border-red-200 cursor-pointer"
                      aria-label="حذف الطلب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6 space-y-1.5 text-xs sm:text-sm bg-cream/60 rounded-2xl border border-sand p-4">
                    <p className="font-bold text-base text-espresso">{reqItem.scentName}</p>
                    {reqItem.inspirationBrand && (
                      <p>
                        <span className="font-bold text-espresso">العطر الشبيه: </span>
                        {reqItem.inspirationBrand}
                      </p>
                    )}
                    {reqItem.scentNotes && (
                      <p>
                        <span className="font-bold text-espresso">النوتات المطلوبة: </span>
                        {reqItem.scentNotes}
                      </p>
                    )}
                    <p>
                      <span className="font-bold text-espresso">المزاج: </span>
                      {reqItem.moodPreference} •{' '}
                      <span className="font-bold text-espresso">الحجم: </span>
                      {sizeLabel}
                    </p>
                    {reqItem.notes && (
                      <p className="text-muted">
                        <span className="font-bold text-espresso">ملاحظات العميل: </span>
                        {reqItem.notes}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-6 space-y-3 text-xs sm:text-sm">
                    <div className="space-y-1">
                      <p>
                        <span className="font-bold text-espresso">العميل: </span>
                        {reqItem.customerName} — {reqItem.customerCity}
                      </p>
                      <p>
                        <span className="font-bold text-espresso">الهاتف: </span>
                        <span dir="ltr" className="font-mono">
                          {reqItem.customerPhone}
                        </span>
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({
                            ...prev,
                            [reqItem.id]: e.target.value,
                          }))
                        }
                        placeholder="ملاحظة الإدارة / السعر المقترح للعميل..."
                        className="flex-1 rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        disabled={busyId === reqItem.id}
                        onClick={() => handleSaveNote(reqItem)}
                        className="px-3 py-2 rounded-xl bg-cream border border-sand text-xs font-bold hover:border-gold flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>حفظ</span>
                      </button>
                    </div>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-full bg-[#1B7A43] text-white text-xs font-bold hover:opacity-95 transition flex items-center justify-center gap-2 shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>تواصل واتساب مع العميل لتأكيد العطر</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
