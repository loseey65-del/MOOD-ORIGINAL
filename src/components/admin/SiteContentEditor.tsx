'use client';

import { useState } from 'react';
import { Save, Plus, Trash2, Loader2, CheckCircle2 } from 'lucide-react';
import type { SiteSettings } from '@/lib/types';
import { ImageUploadField } from './ImageUploadField';

interface SiteContentEditorProps {
  settings: SiteSettings;
  onSave: (next: SiteSettings) => Promise<void>;
}

type CmsTab =
  | 'brand'
  | 'hero'
  | 'custom_request'
  | 'app_updates'
  | 'packaging'
  | 'filters'
  | 'reviews_faq'
  | 'theme';

export function SiteContentEditor({ settings, onSave }: SiteContentEditorProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [activeTab, setActiveTab] = useState<CmsTab>('brand');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newMood, setNewMood] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newBullet, setNewBullet] = useState('');

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-espresso">
            إدارة محتوى الموقع الشامل (CMS)
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            عدّل كل كلمة وصورة ولون وقسم في الموقع بالكامل — الحفظ يظهر للزوار فوراً.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-espresso text-ivory text-xs sm:text-sm font-bold hover:bg-charcoal transition cursor-pointer shadow-sm"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <Save className="w-4 h-4 text-goldLight" />
          )}
          <span>{savedNotice ? 'تم الحفظ بنجاح!' : 'حفظ جميع التعديلات'}</span>
        </button>
      </div>

      {/* CMS Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'brand', label: 'الهوية والواتساب والفوتر' },
          { id: 'hero', label: 'الواجهة الرئيسية والدخول' },
          { id: 'custom_request', label: 'طلب عطر خاص' },
          { id: 'app_updates', label: 'تطبيق الأندرويد والتحديثات' },
          { id: 'packaging', label: 'التغليف المخملي والمعايير' },
          { id: 'filters', label: 'الأمزجة والفئات وعنوان المعرض' },
          { id: 'reviews_faq', label: 'آراء العملاء والأسئلة الشائعة' },
          { id: 'theme', label: 'الألوان والمظهر' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as CmsTab)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              activeTab === t.id
                ? 'bg-espresso text-ivory'
                : 'bg-ivory border border-sand text-espresso hover:border-gold'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rounded-3xl bg-ivory border border-sand p-5 sm:p-7 space-y-5 shadow-sm">
        {activeTab === 'brand' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم العلامة (إنجليزي/رئيسي)</label>
                <input
                  type="text"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الاسم بالعربية</label>
                <input
                  type="text"
                  value={form.brandArabic}
                  onChange={(e) => setForm({ ...form, brandArabic: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الشعار (Tagline)</label>
                <input
                  type="text"
                  value={form.brandTagline}
                  onChange={(e) => setForm({ ...form, brandTagline: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">رقم الواتساب للطلبات (بالكود الدولي)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  placeholder="201000000000"
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm text-left font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الهاتف المعروض</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm text-left font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">العملة</label>
                <input
                  type="text"
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">العنوان / نطاق الشحن</label>
                <input
                  type="text"
                  value={form.cityAddress}
                  onChange={(e) => setForm({ ...form, cityAddress: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">ملاحظة الشحن في السلة والفوتر</label>
                <input
                  type="text"
                  value={form.shippingNote}
                  onChange={(e) => setForm({ ...form, shippingNote: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-3">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.announcementEnabled}
                  onChange={(e) =>
                    setForm({ ...form, announcementEnabled: e.target.checked })
                  }
                  className="accent-espresso"
                />
                <span>إظهار الشريط الإعلاني العلوي</span>
              </label>
              <input
                type="text"
                value={form.announcementText}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">رابط Instagram</label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.instagramUrl}
                  onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                  placeholder="https://instagram.com/..."
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رابط Facebook</label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.facebookUrl}
                  onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                  placeholder="https://facebook.com/..."
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رابط TikTok</label>
                <input
                  type="url"
                  dir="ltr"
                  value={form.tiktokUrl}
                  onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
                  placeholder="https://tiktok.com/@..."
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رسالة الترحيب التلقائية في طلب واتساب</label>
              <input
                type="text"
                value={form.whatsappGreeting}
                onChange={(e) => setForm({ ...form, whatsappGreeting: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">نبذة الفوتر</label>
                <textarea
                  rows={2}
                  value={form.footerAbout}
                  onChange={(e) => setForm({ ...form, footerAbout: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نص حقوق الملكية</label>
                <input
                  type="text"
                  value={form.footerCopyright}
                  onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'hero' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الشارة العلوية (Badge)</label>
                <input
                  type="text"
                  value={form.heroBadge}
                  onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">العنوان الرئيسي</label>
                <input
                  type="text"
                  value={form.heroTitle}
                  onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">الكلمة الذهبية المميزة</label>
                <input
                  type="text"
                  value={form.heroHighlight}
                  onChange={(e) => setForm({ ...form, heroHighlight: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">النص التوضيحي تحت العنوان</label>
              <textarea
                rows={3}
                value={form.heroSubtitle}
                onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">نص الزر الأساسي</label>
                <input
                  type="text"
                  value={form.heroPrimaryCta}
                  onChange={(e) => setForm({ ...form, heroPrimaryCta: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نص الزر الثانوي</label>
                <input
                  type="text"
                  value={form.heroSecondaryCta}
                  onChange={(e) => setForm({ ...form, heroSecondaryCta: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">عنوان بطاقة الـ Hero</label>
                <input
                  type="text"
                  value={form.heroCardTitle}
                  onChange={(e) => setForm({ ...form, heroCardTitle: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">وصف بطاقة الـ Hero</label>
                <input
                  type="text"
                  value={form.heroCardSubtitle}
                  onChange={(e) => setForm({ ...form, heroCardSubtitle: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">شارة البطاقة</label>
                <input
                  type="text"
                  value={form.heroCardBadge}
                  onChange={(e) => setForm({ ...form, heroCardBadge: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <ImageUploadField
              label="صورة الواجهة الرئيسية (Hero)"
              value={form.heroImageUrl}
              onChange={(url) => setForm({ ...form, heroImageUrl: url })}
            />

            <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-3">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.splashEnabled}
                  onChange={(e) => setForm({ ...form, splashEnabled: e.target.checked })}
                  className="accent-espresso"
                />
                <span>تفعيل شاشة الدخول الفخمة (Luxury Splash) عند فتح الموقع/التطبيق</span>
              </label>
              <input
                type="text"
                value={form.splashSubtitle}
                onChange={(e) => setForm({ ...form, splashSubtitle: e.target.value })}
                placeholder="النص الترحيبي أسفل الشعار الملكي..."
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === 'custom_request' && (
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer p-3 rounded-2xl bg-cream/60 border border-sand">
              <input
                type="checkbox"
                checked={form.customRequestEnabled}
                onChange={(e) =>
                  setForm({ ...form, customRequestEnabled: e.target.checked })
                }
                className="accent-espresso"
              />
              <span>تفعيل قسم &ldquo;اطلب عطرك الخاص (روائح غير معروضة)&rdquo; في الموقع</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">الشارة العلوية (Badge)</label>
                <input
                  type="text"
                  value={form.customRequestBadge}
                  onChange={(e) =>
                    setForm({ ...form, customRequestBadge: e.target.value })
                  }
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">عنوان القسم</label>
                <input
                  type="text"
                  value={form.customRequestTitle}
                  onChange={(e) =>
                    setForm({ ...form, customRequestTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">الوصف التوضيحي</label>
              <textarea
                rows={3}
                value={form.customRequestSubtitle}
                onChange={(e) =>
                  setForm({ ...form, customRequestSubtitle: e.target.value })
                }
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">نص زر إرسال الطلب</label>
              <input
                type="text"
                value={form.customRequestCta}
                onChange={(e) =>
                  setForm({ ...form, customRequestCta: e.target.value })
                }
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {activeTab === 'app_updates' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-cream/60 border border-sand">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.appEnabled}
                  onChange={(e) => setForm({ ...form, appEnabled: e.target.checked })}
                  className="accent-espresso"
                />
                <span>إظهار زر ونافذة تحميل تطبيق الأندرويد</span>
              </label>

              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    appBuildNumber: Number(form.appBuildNumber || 1) + 1,
                    appForceUpdateBanner: true,
                  })
                }
                className="px-4 py-2 rounded-full bg-espresso text-goldLight text-xs font-bold cursor-pointer"
              >
                إعلان تحديث جديد (+1 Build)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم التطبيق</label>
                <input
                  type="text"
                  value={form.appName}
                  onChange={(e) => setForm({ ...form, appName: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم الإصدار (Version)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.appVersion}
                  onChange={(e) => setForm({ ...form, appVersion: e.target.value })}
                  placeholder="1.0.0"
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">رقم البناء (Build Number)</label>
                <input
                  type="number"
                  min={1}
                  value={form.appBuildNumber}
                  onChange={(e) =>
                    setForm({ ...form, appBuildNumber: Number(e.target.value) || 1 })
                  }
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رابط تحميل ملف الـ APK المباشر</label>
              <input
                type="url"
                dir="ltr"
                value={form.appApkUrl}
                onChange={(e) => setForm({ ...form, appApkUrl: e.target.value })}
                placeholder="https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-ORIGINAL.apk"
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">ملاحظات التحديث (تظهر للمستخدم في الإشعار)</label>
              <textarea
                rows={2}
                value={form.appReleaseNotes}
                onChange={(e) => setForm({ ...form, appReleaseNotes: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
              <input
                type="checkbox"
                checked={form.appForceUpdateBanner}
                onChange={(e) =>
                  setForm({ ...form, appForceUpdateBanner: e.target.checked })
                }
                className="accent-espresso"
              />
              <span>إظهار شريط &ldquo;يتوفر تحديث جديد&rdquo; بشكل دائم لكل زوار ومستخدمي التطبيق حالياً</span>
            </label>

            <ImageUploadField
              label="أيقونة التطبيق"
              value={form.appIconUrl}
              onChange={(url) => setForm({ ...form, appIconUrl: url })}
            />

            <div className="pt-4 border-t border-sand space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-espresso">تحديثات تطبيق الإدارة (MOOD Admin APK)</h4>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      adminAppBuildNumber: Number(form.adminAppBuildNumber || 6) + 1,
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full bg-velvet text-ivory text-xs font-bold cursor-pointer"
                >
                  تحديث تطبيق الإدارة (+1 Build)
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">إصدار تطبيق الإدارة</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.adminAppVersion || '2.2.0'}
                    onChange={(e) => setForm({ ...form, adminAppVersion: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Build تطبيق الإدارة</label>
                  <input
                    type="number"
                    min={1}
                    value={form.adminAppBuildNumber || 6}
                    onChange={(e) =>
                      setForm({ ...form, adminAppBuildNumber: Number(e.target.value) || 6 })
                    }
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">ملاحظات تحديث تطبيق الإدارة</label>
                <input
                  type="text"
                  value={form.adminAppReleaseNotes || ''}
                  onChange={(e) => setForm({ ...form, adminAppReleaseNotes: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'packaging' && (
          <div className="space-y-6">
            {/* Velvet Packaging */}
            <div className="space-y-4 pb-6 border-b border-sand">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-espresso">قسم التغليف المخملي (VELVET EDITION)</h3>
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.packagingEnabled}
                    onChange={(e) =>
                      setForm({ ...form, packagingEnabled: e.target.checked })
                    }
                    className="accent-espresso"
                  />
                  <span>تفعيل القسم</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">الشارة</label>
                  <input
                    type="text"
                    value={form.packagingBadge}
                    onChange={(e) => setForm({ ...form, packagingBadge: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">العنوان</label>
                  <input
                    type="text"
                    value={form.packagingTitle}
                    onChange={(e) => setForm({ ...form, packagingTitle: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">الوصف</label>
                <textarea
                  rows={2}
                  value={form.packagingDescription}
                  onChange={(e) =>
                    setForm({ ...form, packagingDescription: e.target.value })
                  }
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold">نقاط المميزات</label>
                {form.packagingBullets.map((b, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      value={b}
                      onChange={(e) => {
                        const next = [...form.packagingBullets];
                        next[idx] = e.target.value;
                        setForm({ ...form, packagingBullets: next });
                      }}
                      className="flex-1 rounded-xl border border-sand bg-cream/60 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          packagingBullets: form.packagingBullets.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-red-700 hover:bg-red-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBullet}
                    onChange={(e) => setNewBullet(e.target.value)}
                    placeholder="أضف نقطة ميزة جديدة..."
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newBullet.trim()) return;
                      setForm({
                        ...form,
                        packagingBullets: [...form.packagingBullets, newBullet.trim()],
                      });
                      setNewBullet('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-espresso text-ivory text-xs font-bold cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </div>

              <ImageUploadField
                label="صورة الصندوق المخملي"
                value={form.packagingImageUrl}
                onChange={(url) => setForm({ ...form, packagingImageUrl: url })}
              />
            </div>

            {/* Brand Standards & Trust Items */}
            <div className="space-y-4">
              <h3 className="font-bold text-base text-espresso">قسم معايير MOOD وشريط الثقة</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">عنوان قسم المعايير</label>
                  <input
                    type="text"
                    value={form.storyTitle}
                    onChange={(e) => setForm({ ...form, storyTitle: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">وصف قسم المعايير</label>
                  <input
                    type="text"
                    value={form.storySubtitle}
                    onChange={(e) => setForm({ ...form, storySubtitle: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {form.storyPillars.map((pillar, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-cream/60 border border-sand space-y-2">
                    <input
                      type="text"
                      value={pillar.title}
                      onChange={(e) => {
                        const next = [...form.storyPillars];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setForm({ ...form, storyPillars: next });
                      }}
                      className="w-full rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs font-bold"
                    />
                    <textarea
                      rows={2}
                      value={pillar.description}
                      onChange={(e) => {
                        const next = [...form.storyPillars];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setForm({ ...form, storyPillars: next });
                      }}
                      className="w-full rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2">
                <label className="block text-xs font-bold">بطاقات شريط الثقة أسفل الـ Hero</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {form.trustItems.map((t, idx) => (
                    <div key={t.id} className="p-3 rounded-2xl bg-cream/60 border border-sand space-y-2">
                      <input
                        type="text"
                        value={t.title}
                        onChange={(e) => {
                          const next = [...form.trustItems];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setForm({ ...form, trustItems: next });
                        }}
                        className="w-full rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={t.subtitle}
                        onChange={(e) => {
                          const next = [...form.trustItems];
                          next[idx] = { ...next[idx], subtitle: e.target.value };
                          setForm({ ...form, trustItems: next });
                        }}
                        className="w-full rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'filters' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">العنوان المصغر للمعرض</label>
                <input
                  type="text"
                  value={form.collectionEyebrow}
                  onChange={(e) => setForm({ ...form, collectionEyebrow: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">عنوان قسم المعرض</label>
                <input
                  type="text"
                  value={form.collectionTitle}
                  onChange={(e) => setForm({ ...form, collectionTitle: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">وصف قسم المعرض</label>
                <input
                  type="text"
                  value={form.collectionSubtitle}
                  onChange={(e) => setForm({ ...form, collectionSubtitle: e.target.value })}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Moods */}
              <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-3">
                <h4 className="font-bold text-sm text-espresso">قائمة الأمزجة (Moods)</h4>
                <div className="flex flex-wrap gap-2">
                  {form.moods.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ivory border border-sand text-xs font-bold"
                    >
                      <span>{m}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, moods: form.moods.filter((x) => x !== m) })
                        }
                        className="text-red-700 hover:opacity-75 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMood}
                    onChange={(e) => setNewMood(e.target.value)}
                    placeholder="أضف مزاجاً جديداً..."
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newMood.trim();
                      if (!val || form.moods.includes(val)) return;
                      setForm({ ...form, moods: [...form.moods, val] });
                      setNewMood('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-espresso text-ivory text-xs font-bold cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </div>

              {/* Categories */}
              <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-3">
                <h4 className="font-bold text-sm text-espresso">قائمة الفئات (Categories)</h4>
                <div className="flex flex-wrap gap-2">
                  {form.categories.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-ivory border border-sand text-xs font-bold"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            categories: form.categories.filter((x) => x !== c),
                          })
                        }
                        className="text-red-700 hover:opacity-75 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="أضف فئة جديدة..."
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newCategory.trim();
                      if (!val || form.categories.includes(val)) return;
                      setForm({ ...form, categories: [...form.categories, val] });
                      setNewCategory('');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-espresso text-ivory text-xs font-bold cursor-pointer"
                  >
                    إضافة
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reviews_faq' && (
          <div className="space-y-8">
            {/* Testimonials */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="font-bold text-base text-espresso">آراء العملاء</h3>
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.testimonialsEnabled}
                      onChange={(e) =>
                        setForm({ ...form, testimonialsEnabled: e.target.checked })
                      }
                      className="accent-espresso"
                    />
                    <span>إظهار القسم</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      testimonials: [
                        ...form.testimonials,
                        {
                          id: `rev-${Date.now()}`,
                          name: 'عميل جديد',
                          city: 'القاهرة',
                          perfumeName: 'MOOD',
                          rating: 5,
                          comment: 'تجربة ممتازة وثبات رائع.',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-espresso text-ivory text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة رأي</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.testimonials.map((rev, idx) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-2.5 relative"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          testimonials: form.testimonials.filter((x) => x.id !== rev.id),
                        })
                      }
                      className="absolute top-3 left-3 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-2 gap-2 pl-6">
                      <input
                        type="text"
                        value={rev.name}
                        placeholder="الاسم"
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={rev.city}
                        placeholder="المحافظة"
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...next[idx], city: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={rev.perfumeName}
                        placeholder="اسم العطر"
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...next[idx], perfumeName: e.target.value };
                          setForm({ ...form, testimonials: next });
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={rev.rating}
                        onChange={(e) => {
                          const next = [...form.testimonials];
                          next[idx] = { ...next[idx], rating: Number(e.target.value) || 5 };
                          setForm({ ...form, testimonials: next });
                        }}
                        className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={rev.comment}
                      onChange={(e) => {
                        const next = [...form.testimonials];
                        next[idx] = { ...next[idx], comment: e.target.value };
                        setForm({ ...form, testimonials: next });
                      }}
                      className="w-full rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                    />
                    <ImageUploadField
                      label="صورة التقييم / العطر (اختياري)"
                      value={rev.imageUrl || ''}
                      onChange={(url) => {
                        const next = [...form.testimonials];
                        next[idx] = { ...next[idx], imageUrl: url };
                        setForm({ ...form, testimonials: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* FAQs */}
            <div className="space-y-4 pt-6 border-t border-sand">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="font-bold text-base text-espresso">الأسئلة الشائعة</h3>
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.faqEnabled}
                      onChange={(e) => setForm({ ...form, faqEnabled: e.target.checked })}
                      className="accent-espresso"
                    />
                    <span>إظهار القسم</span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      faqs: [
                        ...form.faqs,
                        {
                          id: `faq-${Date.now()}`,
                          question: 'سؤال جديد؟',
                          answer: 'الإجابة هنا.',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-espresso text-ivory text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة سؤال</span>
                </button>
              </div>

              <div className="space-y-3">
                {form.faqs.map((faq, idx) => (
                  <div
                    key={faq.id}
                    className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-2 relative"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          faqs: form.faqs.filter((x) => x.id !== faq.id),
                        })
                      }
                      className="absolute top-3 left-3 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...form.faqs];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setForm({ ...form, faqs: next });
                      }}
                      className="w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-xs font-bold pl-8"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...form.faqs];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setForm({ ...form, faqs: next });
                      }}
                      className="w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-2">
                <label className="block text-xs font-bold">اللون الأساسي الداكن (Espresso)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={form.primaryColor}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-2">
                <label className="block text-xs font-bold">اللون الذهبي المميز (Gold)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={form.accentColor}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-cream/60 border border-sand space-y-2">
                <label className="block text-xs font-bold">لون المخمل الملكي (Velvet)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.velvetColor}
                    onChange={(e) => setForm({ ...form, velvetColor: e.target.value })}
                    className="w-12 h-10 rounded-lg cursor-pointer"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={form.velvetColor}
                    onChange={(e) => setForm({ ...form, velvetColor: e.target.value })}
                    className="flex-1 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-cream/60 border border-sand">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableGiftNote}
                  onChange={(e) => setForm({ ...form, enableGiftNote: e.target.checked })}
                  className="accent-espresso"
                />
                <span>تفعيل خيار طلب الصندوق المخملي وملاحظة الإهداء داخل السلة</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
