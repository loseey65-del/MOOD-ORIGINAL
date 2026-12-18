'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, X, Star, CheckCircle2, Loader2 } from 'lucide-react';
import type { Perfume, PerfumeAccent, SiteSettings } from '@/lib/types';
import { ImageUploadField } from './ImageUploadField';

interface PerfumesManagerProps {
  perfumes: Perfume[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: Omit<Perfume, 'id' | 'slug' | 'createdAt' | 'updatedAt'> = {
  name: '',
  englishName: '',
  tagline: '',
  description: '',
  mood: 'هادئ',
  category: 'للجنسين',
  accent: 'espresso',
  price30ml: 500,
  price50ml: 780,
  oldPrice30ml: null,
  oldPrice50ml: null,
  available30ml: true,
  available50ml: true,
  topNote: '',
  heartNote: '',
  baseNote: '',
  concentration: 'Extrait de Parfum 30%',
  longevity: '10 - 12 ساعة',
  sillage: 'فوحان قوي',
  imageUrl: '/images/hero-noir.jpg',
  isFeatured: false,
  isBestseller: false,
  inStock: true,
  sortOrder: 0,
};

export function PerfumesManager({
  perfumes,
  settings,
  onRefresh,
}: PerfumesManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openCreate() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      mood: settings.moods[0] || 'هادئ',
      category: settings.categories[0] || 'للجنسين',
      sortOrder: perfumes.length + 1,
    });
    setError('');
    setModalOpen(true);
  }

  function openEdit(p: Perfume) {
    setEditingId(p.id);
    setForm({
      name: p.name,
      englishName: p.englishName,
      tagline: p.tagline,
      description: p.description,
      mood: p.mood,
      category: p.category,
      accent: p.accent,
      price30ml: p.price30ml,
      price50ml: p.price50ml,
      oldPrice30ml: p.oldPrice30ml,
      oldPrice50ml: p.oldPrice50ml,
      available30ml: p.available30ml,
      available50ml: p.available50ml,
      topNote: p.topNote,
      heartNote: p.heartNote,
      baseNote: p.baseNote,
      concentration: p.concentration,
      longevity: p.longevity,
      sillage: p.sillage,
      imageUrl: p.imageUrl,
      isFeatured: p.isFeatured,
      isBestseller: p.isBestseller,
      inStock: p.inStock,
      sortOrder: p.sortOrder,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const endpoint = editingId
        ? `/api/admin/perfumes/${editingId}`
        : '/api/admin/perfumes';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'تعذر حفظ العطر');
        setSaving(false);
        return;
      }

      setModalOpen(false);
      await onRefresh();
    } catch {
      setError('حدث خطأ في الاتصال');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p: Perfume) {
    if (!confirm(`هل أنت متأكد من حذف "${p.name}"؟`)) return;
    await fetch(`/api/admin/perfumes/${p.id}`, { method: 'DELETE' });
    await onRefresh();
  }

  async function toggleQuickFlag(
    p: Perfume,
    field: 'inStock' | 'isBestseller' | 'isFeatured'
  ) {
    await fetch(`/api/admin/perfumes/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !p[field] }),
    });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-espresso">
            إدارة كتالوج العطور ({perfumes.length})
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            أضف، عدّل، أو احذف العطور مع التحكم الكامل بأسعار 30 مل و 50 مل والصور والهرم العطري.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-espresso text-ivory text-xs sm:text-sm font-bold hover:bg-charcoal transition cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4 text-goldLight" />
          <span>إضافة عطر جديد</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {perfumes.map((p) => (
          <div
            key={p.id}
            className="rounded-3xl bg-ivory border border-sand p-4 flex flex-col justify-between gap-4 shadow-sm"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <img
                  src={p.imageUrl || '/images/hero-noir.jpg'}
                  alt={p.name}
                  className="w-16 h-20 rounded-2xl object-cover border border-sand shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className="px-2 py-0.5 rounded-full bg-espresso text-goldLight text-[10px] font-bold">
                      {p.mood}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-cream border border-sand text-[10px] font-semibold">
                      {p.category}
                    </span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-espresso truncate">
                    {p.name}
                  </h3>
                  <p className="text-[11px] font-display text-muted truncate">
                    {p.englishName}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-cream/70 p-2.5 rounded-2xl border border-sand mb-3">
                <div>
                  <span className="text-muted block">30 مل:</span>
                  <strong className="text-espresso">
                    {p.available30ml
                      ? `${p.price30ml.toLocaleString('ar-EG')} ${settings.currency}`
                      : 'غير مفعل'}
                  </strong>
                </div>
                <div>
                  <span className="text-muted block">50 مل:</span>
                  <strong className="text-espresso">
                    {p.available50ml
                      ? `${p.price50ml.toLocaleString('ar-EG')} ${settings.currency}`
                      : 'غير مفعل'}
                  </strong>
                </div>
              </div>

              {/* Quick Toggles */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleQuickFlag(p, 'inStock')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                    p.inStock
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{p.inStock ? 'متوفر' : 'غير متوفر'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleQuickFlag(p, 'isBestseller')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer flex items-center gap-1 ${
                    p.isBestseller
                      ? 'bg-velvet text-ivory border-velvet'
                      : 'bg-cream text-muted border-sand'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  <span>الأكثر مبيعاً</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-sand/70">
              <button
                type="button"
                onClick={() => openEdit(p)}
                className="flex-1 py-2 px-3 rounded-xl bg-cream border border-sand text-xs font-bold text-espresso hover:border-gold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>تعديل</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(p)}
                className="py-2 px-3 rounded-xl border border-sand text-xs font-bold text-red-700 hover:bg-red-50 transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-3xl rounded-3xl bg-ivory border border-sand shadow-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-sand">
              <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-espresso">
                {editingId ? 'تعديل العطر' : 'إضافة عطر جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-full bg-cream border border-sand flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">
                    اسم العطر بالعربية *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">
                    الاسم بالإنجليزية
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.englishName}
                    onChange={(e) => setForm({ ...form, englishName: e.target.value })}
                    placeholder="OUD ESPRESSO NOIR"
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">المزاج *</label>
                  <select
                    value={form.mood}
                    onChange={(e) => setForm({ ...form, mood: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-sm"
                  >
                    {settings.moods.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">الفئة *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-sm"
                  >
                    {settings.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">طابع اللون</label>
                  <select
                    value={form.accent}
                    onChange={(e) =>
                      setForm({ ...form, accent: e.target.value as PerfumeAccent })
                    }
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-sm"
                  >
                    <option value="espresso">إسبريسو</option>
                    <option value="velvet">مخملي عنابي</option>
                    <option value="gold">ذهبي</option>
                    <option value="rose">وردي</option>
                    <option value="sage">زيتوني</option>
                  </select>
                </div>
              </div>

              {/* 30ml & 50ml Pricing Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-cream/60 p-4 rounded-2xl border border-sand">
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-espresso cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.available30ml}
                      onChange={(e) => setForm({ ...form, available30ml: e.target.checked })}
                      className="accent-espresso"
                    />
                    <span>تفعيل حجم 30 مل</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[11px] text-muted">سعر 30 مل ({settings.currency})</span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={form.price30ml}
                        onChange={(e) =>
                          setForm({ ...form, price30ml: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-muted">السعر قبل الخصم</span>
                      <input
                        type="number"
                        min={0}
                        value={form.oldPrice30ml ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            oldPrice30ml: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        placeholder="اختياري"
                        className="w-full rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-bold text-espresso cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.available50ml}
                      onChange={(e) => setForm({ ...form, available50ml: e.target.checked })}
                      className="accent-espresso"
                    />
                    <span>تفعيل حجم 50 مل</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[11px] text-muted">سعر 50 مل ({settings.currency})</span>
                      <input
                        type="number"
                        min={1}
                        required
                        value={form.price50ml}
                        onChange={(e) =>
                          setForm({ ...form, price50ml: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-muted">السعر قبل الخصم</span>
                      <input
                        type="number"
                        min={0}
                        value={form.oldPrice50ml ?? ''}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            oldPrice50ml: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        placeholder="اختياري"
                        className="w-full rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-espresso mb-1">
                  جملة تسويقية مختصرة (Tagline)
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-espresso mb-1">وصف العطر</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">الافتتاحية</label>
                  <input
                    type="text"
                    value={form.topNote}
                    onChange={(e) => setForm({ ...form, topNote: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">قلب العطر</label>
                  <input
                    type="text"
                    value={form.heartNote}
                    onChange={(e) => setForm({ ...form, heartNote: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">القاعدة</label>
                  <input
                    type="text"
                    value={form.baseNote}
                    onChange={(e) => setForm({ ...form, baseNote: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">التركيز</label>
                  <input
                    type="text"
                    value={form.concentration}
                    onChange={(e) => setForm({ ...form, concentration: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">الثبات</label>
                  <input
                    type="text"
                    value={form.longevity}
                    onChange={(e) => setForm({ ...form, longevity: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-espresso mb-1">الفوحان</label>
                  <input
                    type="text"
                    value={form.sillage}
                    onChange={(e) => setForm({ ...form, sillage: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <ImageUploadField
                label="صورة العطر"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
              />

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.inStock}
                    onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                    className="accent-espresso"
                  />
                  <span>متوفر للبيع</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestseller}
                    onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                    className="accent-espresso"
                  />
                  <span>شارة الأكثر مبيعاً</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="accent-espresso"
                  />
                  <span>عطر مميز</span>
                </label>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span>الترتيب:</span>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
                    }
                    className="w-16 rounded-lg border border-sand bg-cream px-2 py-1 text-center"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-sand flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-sand text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-full bg-espresso text-ivory text-xs font-bold hover:bg-charcoal transition flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingId ? 'حفظ التعديلات' : 'إضافة العطر'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
