'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Lock,
  LogOut,
  ExternalLink,
  Package,
  ShoppingBag,
  LayoutTemplate,
  KeyRound,
  Loader2,
  Wand2,
  LayoutDashboard,
  Bell,
  Wallet,
  TrendingUp,
  Smartphone,
  Download,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import type {
  CustomScentRequest,
  OrderRecord,
  Perfume,
  SiteSettings,
} from '@/lib/types';
import { PerfumesManager } from './PerfumesManager';
import { OrdersManager } from './OrdersManager';
import { CustomRequestsManager } from './CustomRequestsManager';
import { SiteContentEditor } from './SiteContentEditor';

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialSettings: SiteSettings;
  initialPerfumes: Perfume[];
  initialOrders: OrderRecord[];
  initialCustomRequests: CustomScentRequest[];
}

type AdminTab = 'overview' | 'perfumes' | 'orders' | 'custom_requests' | 'cms' | 'security';

export function AdminDashboard({
  initialAuthenticated,
  initialSettings,
  initialPerfumes,
  initialOrders,
  initialCustomRequests,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [perfumes, setPerfumes] = useState<Perfume[]>(initialPerfumes);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [customRequests, setCustomRequests] = useState<CustomScentRequest[]>(
    initialCustomRequests
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [refreshing, setRefreshing] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMessage, setPwdMessage] = useState('');

  async function refreshAll() {
    setRefreshing(true);
    try {
      const [sRes, pRes, oRes, cRes] = await Promise.all([
        fetch('/api/admin/settings'),
        fetch('/api/admin/perfumes'),
        fetch('/api/orders'),
        fetch('/api/custom-requests'),
      ]);
      if (sRes.ok) {
        const sData = (await sRes.json()) as { settings: SiteSettings };
        setSettings(sData.settings);
      }
      if (pRes.ok) {
        const pData = (await pRes.json()) as { perfumes: Perfume[] };
        setPerfumes(pData.perfumes);
      }
      if (oRes.ok) {
        const oData = (await oRes.json()) as { orders: OrderRecord[] };
        setOrders(oData.orders);
      }
      if (cRes.ok) {
        const cData = (await cRes.json()) as { requests: CustomScentRequest[] };
        setCustomRequests(cData.requests);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setLoginError(data.error || 'كلمة المرور غير صحيحة');
        setLoggingIn(false);
        return;
      }
      setAuthenticated(true);
      setPassword('');
      await refreshAll();
    } catch {
      setLoginError('حدث خطأ في الاتصال');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
  }

  async function handleSaveSettings(nextSettings: SiteSettings) {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: nextSettings }),
    });
    if (res.ok) {
      const data = (await res.json()) as { settings: SiteSettings };
      setSettings(data.settings);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMessage('');
    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      setPwdMessage(data.error || 'تعذر تغيير كلمة المرور');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPwdMessage('تم تحديث كلمة مرور الإدارة بنجاح!');
  }

  // XSPY-inspired Royal Dark Luxury Login Screen
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#070610] via-[#130D24] to-[#080710] text-white flex items-center justify-center p-5 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-28 right-1/4 w-80 h-80 rounded-full bg-[#6D4AFF]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/4 w-80 h-80 rounded-full bg-[#C8A46D]/15 blur-3xl" />

        <div className="w-full max-w-md rounded-3xl bg-[#11101E]/95 backdrop-blur-xl border border-white/10 p-7 sm:p-9 shadow-2xl space-y-6 relative z-10">
          <div className="text-center space-y-3">
            <div className="w-20 h-20 rounded-2xl mx-auto overflow-hidden border border-[#C8A46D]/50 shadow-xl shadow-[#6D4AFF]/20">
              <img
                src="/images/app-icon.png"
                alt="MOOD Admin"
                className="w-full h-full object-cover"
              />
            </div>

            <p className="font-display text-xs tracking-[0.26em] uppercase text-[#DFC394] font-bold pt-1">
              MOOD | ADMIN CONSOLE
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              مرحباً بعودتك
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              سجّل الدخول للتحكم الكامل في متجر {settings.brandName}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-red-200 text-xs font-bold text-center">
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                كلمة مرور الإدارة
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-white/15 bg-[#1B1930] pr-10 pl-10 py-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8A46D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="إظهار كلمة المرور"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#5B46F6] via-[#8B5CF6] to-[#C8A46D] text-white font-extrabold text-sm shadow-lg shadow-[#5B46F6]/25 hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>تسجيل الدخول</span>
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-[#DFC394] transition font-semibold">
              العودة للمتجر ←
            </Link>
            <a
              href="https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-Admin.apk"
              className="inline-flex items-center gap-1 text-[#DFC394] hover:underline font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تطبيق الإدارة APK</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const newOrdersCount = orders.filter((o) => o.status === 'new').length;
  const newCustomCount = customRequests.filter((r) => r.status === 'new').length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.subtotal, 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#070814] via-[#100D22] to-[#080812] text-white pb-24 lg:pb-12">
      {/* Spacious Dark Top Header */}
      <header className="sticky top-0 z-30 bg-[#0A0B18]/90 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/images/app-icon.png"
              alt="MOOD"
              className="w-10 h-10 rounded-xl object-cover border border-[#C8A46D]/50 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold text-white truncate">
                مرحباً، إدارة {settings.brandName}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                ملخص المتجر والطلبات الخاصة اليوم
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={refreshAll}
              className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white hover:border-[#C8A46D]/50 transition cursor-pointer relative"
              aria-label="تحديث البيانات"
              title="تحديث البيانات"
            >
              {newOrdersCount + newCustomCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-[10px] font-extrabold text-white flex items-center justify-center">
                  {newOrdersCount + newCustomCount}
                </span>
              )}
              {refreshing ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[#DFC394]" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 border border-white/15 text-[#DFC394] text-xs font-bold hover:bg-[#C8A46D] hover:text-[#1A1310] transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة الموقع</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-10 h-10 sm:w-auto sm:px-3.5 sm:py-2 rounded-full bg-white/5 border border-white/15 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              aria-label="خروج"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Desktop Navigation Tabs */}
        <div className="hidden lg:flex flex-wrap gap-2 bg-[#121225]/90 p-2 rounded-2xl border border-white/10">
          {[
            { id: 'overview', label: 'الرئيسية والإحصائيات', icon: LayoutDashboard, badge: 0 },
            { id: 'perfumes', label: `العطور (${perfumes.length})`, icon: Package, badge: 0 },
            { id: 'orders', label: `الطلبات (${orders.length})`, icon: ShoppingBag, badge: newOrdersCount },
            { id: 'custom_requests', label: `عطور خاصة (${customRequests.length})`, icon: Wand2, badge: newCustomCount },
            { id: 'cms', label: 'تعديل كل محتوى الموقع', icon: LayoutTemplate, badge: 0 },
            { id: 'security', label: 'الأمان', icon: KeyRound, badge: 0 },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as AdminTab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#5B46F6] to-[#C8A46D] text-white shadow-md'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
                {t.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px]">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW TAB (XSPY Trader KPI Cards Layout) */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* KPI 1: Revenue */}
              <div
                onClick={() => setActiveTab('orders')}
                className="rounded-2xl bg-[#131426]/95 border border-white/10 p-5 sm:p-6 flex items-center justify-between gap-4 hover:border-[#C8A46D]/40 transition cursor-pointer shadow-lg"
              >
                <div className="space-y-1.5">
                  <p className="text-xs sm:text-sm font-semibold text-slate-400">
                    إجمالي المبيعات المسجلة
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">
                    {totalRevenue.toLocaleString('ar-EG')} {settings.currency}
                  </p>
                  <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>من {orders.filter((o) => o.status !== 'cancelled').length} طلب نشط</span>
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-400 shrink-0">
                  <Wallet className="w-6 h-6" />
                </div>
              </div>

              {/* KPI 2: Orders */}
              <div
                onClick={() => setActiveTab('orders')}
                className="rounded-2xl bg-[#131426]/95 border border-white/10 p-5 sm:p-6 flex items-center justify-between gap-4 hover:border-[#C8A46D]/40 transition cursor-pointer shadow-lg"
              >
                <div className="space-y-1.5">
                  <p className="text-xs sm:text-sm font-semibold text-slate-400">
                    طلبات المتجر ({orders.length})
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">
                    {newOrdersCount} <span className="text-base font-bold text-slate-400">جديد</span>
                  </p>
                  <p className="text-xs text-emerald-400 font-semibold">
                    اضغط لمتابعة الطلبات ومراسلة العملاء
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              </div>

              {/* KPI 3: Bespoke Custom Scent Requests */}
              <div
                onClick={() => setActiveTab('custom_requests')}
                className="rounded-2xl bg-[#131426]/95 border border-white/10 p-5 sm:p-6 flex items-center justify-between gap-4 hover:border-[#C8A46D]/40 transition cursor-pointer shadow-lg"
              >
                <div className="space-y-1.5">
                  <p className="text-xs sm:text-sm font-semibold text-slate-400">
                    طلبات الروائح الخاصة ({customRequests.length})
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">
                    {newCustomCount} <span className="text-base font-bold text-slate-400">بانتظار التجهيز</span>
                  </p>
                  <p className="text-xs text-purple-300 font-semibold">
                    روائح غير معروضة طلبها العملاء بالاسم
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-400 shrink-0">
                  <Wand2 className="w-6 h-6" />
                </div>
              </div>

              {/* KPI 4: Catalog Perfumes */}
              <div
                onClick={() => setActiveTab('perfumes')}
                className="rounded-2xl bg-[#131426]/95 border border-white/10 p-5 sm:p-6 flex items-center justify-between gap-4 hover:border-[#C8A46D]/40 transition cursor-pointer shadow-lg"
              >
                <div className="space-y-1.5">
                  <p className="text-xs sm:text-sm font-semibold text-slate-400">
                    كتالوج العطور (30 / 50 مل)
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">
                    {perfumes.length} <span className="text-base font-bold text-slate-400">عطر</span>
                  </p>
                  <p className="text-xs text-[#DFC394] font-semibold">
                    تعديل الأسعار، الصور، والهرم العطري
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Package className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Android Apps & Quick Actions Card */}
            <div className="rounded-2xl bg-[#131426]/95 border border-white/10 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#C8A46D]/15 border border-[#C8A46D]/35 flex items-center justify-center text-[#DFC394]">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-white">
                      تطبيقات الأندرويد الرسمية (v{settings.appVersion} • Build {settings.appBuildNumber})
                    </h2>
                    <p className="text-xs text-slate-400">
                      نسخة مستقلة للعملاء ونسخة مستقلة خاصة بالإدارة فقط
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('cms')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B46F6] to-[#C8A46D] text-white text-xs font-bold cursor-pointer"
                >
                  إدارة التحديثات والمحتوى
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <a
                  href="https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-ORIGINAL.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-[#C8A46D]/50 transition flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm text-white">تطبيق العملاء (MOOD-ORIGINAL.apk)</p>
                    <p className="text-xs text-slate-400">النسخة الرسمية لمتجر العملاء</p>
                  </div>
                  <Download className="w-5 h-5 text-[#DFC394]" />
                </a>

                <a
                  href="https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-Admin.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-[#8B5CF6]/60 transition flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm text-white">تطبيق الإدارة (MOOD-Admin.apk)</p>
                    <p className="text-xs text-slate-400">تطبيق خاص للأدمن فقط بكلمة مرور</p>
                  </div>
                  <Download className="w-5 h-5 text-[#8B5CF6]" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Content Panels wrapped cleanly for crisp Arabic readability */}
        {activeTab === 'perfumes' && (
          <div className="rounded-3xl bg-cream text-espresso p-4 sm:p-6 border border-white/10 shadow-xl">
            <PerfumesManager
              perfumes={perfumes}
              settings={settings}
              onRefresh={refreshAll}
            />
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="rounded-3xl bg-cream text-espresso p-4 sm:p-6 border border-white/10 shadow-xl">
            <OrdersManager
              orders={orders}
              currency={settings.currency}
              onRefresh={refreshAll}
            />
          </div>
        )}

        {activeTab === 'custom_requests' && (
          <div className="rounded-3xl bg-cream text-espresso p-4 sm:p-6 border border-white/10 shadow-xl">
            <CustomRequestsManager
              requests={customRequests}
              brandName={settings.brandName}
              onRefresh={refreshAll}
            />
          </div>
        )}

        {activeTab === 'cms' && (
          <div className="rounded-3xl bg-cream text-espresso p-4 sm:p-6 border border-white/10 shadow-xl space-y-6">
            <SiteContentEditor settings={settings} onSave={handleSaveSettings} />
            <div className="pt-4 border-t border-sand flex justify-end">
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-sand bg-ivory text-xs font-bold text-espresso cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>تغيير كلمة مرور الأدمن</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="max-w-lg rounded-3xl bg-[#131426] border border-white/10 p-6 space-y-4 shadow-xl text-white">
            <h2 className="text-xl font-bold text-white">تغيير كلمة مرور لوحة التحكم</h2>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  كلمة المرور الحالية
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#1B1930] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  كلمة المرور الجديدة
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#1B1930] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              {pwdMessage && (
                <p className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 p-2.5 rounded-xl">
                  {pwdMessage}
                </p>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#5B46F6] to-[#C8A46D] text-white text-xs font-bold cursor-pointer"
              >
                تحديث كلمة المرور
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Mobile & Admin-APK 5-Tab Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0B18]/95 backdrop-blur-lg border-t border-white/10 px-1 py-2 grid grid-cols-5 gap-1 text-[10px] font-bold"
        aria-label="قائمة الإدارة"
      >
        {[
          { id: 'overview', label: 'الرئيسية', icon: LayoutDashboard, badge: 0 },
          { id: 'perfumes', label: 'العطور', icon: Package, badge: 0 },
          { id: 'orders', label: 'الطلبات', icon: ShoppingBag, badge: newOrdersCount },
          { id: 'custom_requests', label: 'عطر خاص', icon: Wand2, badge: newCustomCount },
          { id: 'cms', label: 'التحكم', icon: LayoutTemplate, badge: 0 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition cursor-pointer ${
                active ? 'text-[#DFC394]' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="absolute top-0 left-2 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
