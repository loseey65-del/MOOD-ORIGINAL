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

export function AdminDashboard({
  initialAuthenticated,
  initialSettings,
  initialPerfumes,
  initialOrders,
  initialCustomRequests,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [perfumes, setPerfumes] = useState<Perfume[]>(initialPerfumes);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [customRequests, setCustomRequests] = useState<CustomScentRequest[]>(
    initialCustomRequests
  );
  const [activeTab, setActiveTab] = useState<
    'perfumes' | 'orders' | 'custom_requests' | 'cms' | 'security'
  >('perfumes');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMessage, setPwdMessage] = useState('');

  async function refreshAll() {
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

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-espresso text-ivory flex items-center justify-center p-4 luxury-grain">
        <div className="w-full max-w-md rounded-3xl bg-ivory text-espresso border border-gold/40 p-7 sm:p-9 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-espresso text-gold mx-auto flex items-center justify-center border border-gold/40">
              <Lock className="w-6 h-6" />
            </div>
            <p className="font-display text-xs tracking-widest uppercase text-gold font-bold">
              {settings.brandName}
            </p>
            <h1 className="font-editorial text-3xl font-bold text-espresso">
              لوحة تحكم الإدارة
            </h1>
            <p className="text-xs text-muted">
              أدخل كلمة المرور لإدارة العطور، الطلبات، ومحتوى الموقع بالكامل.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold text-center">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold mb-1.5">كلمة مرور الإدارة</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-sand bg-cream/70 px-4 py-3 text-sm focus:outline-none focus:border-gold"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-full bg-espresso text-ivory font-bold text-sm hover:bg-charcoal transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>دخول لوحة التحكم</span>
            </button>
          </form>

          <div className="text-center pt-2 border-t border-sand">
            <Link href="/" className="text-xs font-bold text-muted hover:text-espresso">
              العودة إلى المتجر ←
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const newOrdersCount = orders.filter((o) => o.status === 'new').length;
  const newCustomCount = customRequests.filter((r) => r.status === 'new').length;

  return (
    <div className="min-h-screen bg-cream/60 text-espresso">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-espresso text-ivory border-b border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gold text-espresso flex items-center justify-center font-display font-bold">
              M
            </div>
            <div>
              <span className="font-display font-bold text-sm sm:text-base text-goldLight block leading-none">
                {settings.brandName} — Admin
              </span>
              <span className="text-[11px] text-ivory/70">إدارة المتجر والمحتوى</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-charcoal border border-gold/40 text-goldLight text-xs font-bold hover:bg-gold hover:text-espresso transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>معاينة الموقع</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-ivory/20 text-xs font-semibold hover:bg-ivory/10 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Primary Navigation Tabs */}
        <div className="flex flex-wrap gap-2.5 bg-ivory p-2 rounded-2xl border border-sand shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('perfumes')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'perfumes'
                ? 'bg-espresso text-ivory'
                : 'text-espresso hover:bg-cream'
            }`}
          >
            <Package className="w-4 h-4 text-gold" />
            <span>العطور ({perfumes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-espresso text-ivory'
                : 'text-espresso hover:bg-cream'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-gold" />
            <span>الطلبات ({orders.length})</span>
            {newOrdersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-velvet text-ivory text-[10px] font-extrabold">
                {newOrdersCount} جديد
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('custom_requests')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'custom_requests'
                ? 'bg-espresso text-ivory'
                : 'text-espresso hover:bg-cream'
            }`}
          >
            <Wand2 className="w-4 h-4 text-gold" />
            <span>عطور خاصة ({customRequests.length})</span>
            {newCustomCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-velvet text-ivory text-[10px] font-extrabold">
                {newCustomCount} جديد
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cms')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'cms'
                ? 'bg-espresso text-ivory'
                : 'text-espresso hover:bg-cream'
            }`}
          >
            <LayoutTemplate className="w-4 h-4 text-gold" />
            <span>تعديل كل محتوى الموقع</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'security'
                ? 'bg-espresso text-ivory'
                : 'text-espresso hover:bg-cream'
            }`}
          >
            <KeyRound className="w-4 h-4 text-gold" />
            <span>الأمان وكلمة المرور</span>
          </button>
        </div>

        {/* Active Panel */}
        {activeTab === 'perfumes' && (
          <PerfumesManager
            perfumes={perfumes}
            settings={settings}
            onRefresh={refreshAll}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersManager
            orders={orders}
            currency={settings.currency}
            onRefresh={refreshAll}
          />
        )}

        {activeTab === 'custom_requests' && (
          <CustomRequestsManager
            requests={customRequests}
            brandName={settings.brandName}
            onRefresh={refreshAll}
          />
        )}

        {activeTab === 'cms' && (
          <SiteContentEditor settings={settings} onSave={handleSaveSettings} />
        )}

        {activeTab === 'security' && (
          <div className="max-w-lg rounded-3xl bg-ivory border border-sand p-6 space-y-4 shadow-sm">
            <h2 className="font-editorial text-2xl font-bold text-espresso">
              تغيير كلمة مرور لوحة التحكم
            </h2>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">كلمة المرور الحالية</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">كلمة المرور الجديدة</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-sand bg-cream/60 px-3.5 py-2 text-sm"
                />
              </div>
              {pwdMessage && (
                <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">
                  {pwdMessage}
                </p>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-espresso text-ivory text-xs font-bold cursor-pointer"
              >
                تحديث كلمة المرور
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
