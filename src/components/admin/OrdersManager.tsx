'use client';

import { useState } from 'react';
import { Trash2, MessageCircle, Gift, Package } from 'lucide-react';
import type { OrderRecord, OrderStatus } from '@/lib/types';

interface OrdersManagerProps {
  orders: OrderRecord[];
  currency: string;
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<OrderStatus, { label: string; badge: string }> = {
  new: { label: 'طلب جديد', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  confirmed: { label: 'تم التأكيد', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  shipping: { label: 'قيد الشحن', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  delivered: { label: 'تم التسليم', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'ملغي', badge: 'bg-red-100 text-red-800 border-red-200' },
};

export function OrdersManager({ orders, currency, onRefresh }: OrdersManagerProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  async function handleStatusChange(id: string, status: OrderStatus) {
    setUpdatingId(id);
    try {
      await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string, code: string) {
    if (!confirm(`حذف الطلب ${code} نهائياً؟`)) return;
    setUpdatingId(id);
    try {
      await fetch(`/api/orders/${id}`, { method: 'DELETE' });
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  }

  const filtered =
    filterStatus === 'all' ? orders : orders.filter((o) => o.status === filterStatus);

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.subtotal, 0);
  const newCount = orders.filter((o) => o.status === 'new').length;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">إجمالي الطلبات</p>
          <p className="text-2xl font-extrabold text-espresso mt-1">{orders.length}</p>
        </div>
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">طلبات جديدة بانتظار التأكيد</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{newCount}</p>
        </div>
        <div className="rounded-2xl bg-ivory border border-sand p-4">
          <p className="text-xs text-muted">إجمالي قيمة المبيعات (غير الملغاة)</p>
          <p className="text-2xl font-extrabold text-emerald-800 mt-1">
            {totalRevenue.toLocaleString('ar-EG')} {currency}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'الكل' },
          { key: 'new', label: 'جديد' },
          { key: 'confirmed', label: 'تم التأكيد' },
          { key: 'shipping', label: 'قيد الشحن' },
          { key: 'delivered', label: 'تم التسليم' },
          { key: 'cancelled', label: 'ملغي' },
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

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-ivory border border-sand p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-gold mx-auto" />
          <p className="font-editorial text-2xl font-bold text-espresso">لا توجد طلبات هنا</p>
          <p className="text-xs text-muted">ستظهر طلبات العملاء المسجلة من المتجر هنا فوراً.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const st = STATUS_LABELS[order.status] || STATUS_LABELS.new;
            const phoneDigits = order.customerPhone.replace(/\D/g, '');
            const waNumber = phoneDigits.startsWith('0') ? `2${phoneDigits}` : phoneDigits;

            return (
              <div
                key={order.id}
                className="rounded-3xl bg-ivory border border-sand p-5 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/70 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-extrabold text-sm bg-espresso text-goldLight px-3 py-1 rounded-full">
                      {order.orderCode}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${st.badge}`}>
                      {st.label}
                    </span>
                    {order.giftBoxRequested && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-velvet/10 text-velvet border border-velvet/25 text-xs font-bold">
                        <Gift className="w-3.5 h-3.5" />
                        <span>صندوق مخملي هدية</span>
                      </span>
                    )}
                    <span className="text-xs text-muted">
                      {new Date(order.createdAt).toLocaleString('ar-EG')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      disabled={updatingId === order.id}
                      value={order.status}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      className="rounded-xl border border-sand bg-cream px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <option value="new">طلب جديد</option>
                      <option value="confirmed">تم التأكيد</option>
                      <option value="shipping">قيد الشحن</option>
                      <option value="delivered">تم التسليم</option>
                      <option value="cancelled">ملغي</option>
                    </select>
                    <button
                      type="button"
                      disabled={updatingId === order.id}
                      onClick={() => handleDelete(order.id, order.orderCode)}
                      className="p-2 rounded-xl border border-sand text-muted hover:text-red-700 hover:border-red-200 cursor-pointer"
                      aria-label="حذف الطلب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-5 space-y-1 text-xs sm:text-sm">
                    <p>
                      <span className="font-bold text-espresso">العميل: </span>
                      {order.customerName}
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="font-bold text-espresso">الهاتف: </span>
                      <span dir="ltr" className="font-mono">
                        {order.customerPhone}
                      </span>
                      <a
                        href={`https://wa.me/${waNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B7A43] underline"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>مراسلة</span>
                      </a>
                    </p>
                    <p>
                      <span className="font-bold text-espresso">المحافظة: </span>
                      {order.customerCity}
                    </p>
                    {order.customerAddress && (
                      <p>
                        <span className="font-bold text-espresso">العنوان: </span>
                        {order.customerAddress}
                      </p>
                    )}
                    {order.giftNote && (
                      <p className="text-velvet font-semibold bg-cream p-2 rounded-xl border border-sand mt-1">
                        ملاحظة الإهداء: {order.giftNote}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-7 bg-cream/60 rounded-2xl border border-sand p-3.5 space-y-2">
                    {order.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs sm:text-sm border-b border-sand/60 pb-1.5 last:border-0 last:pb-0"
                      >
                        <span>
                          <strong className="text-espresso">{item.name}</strong> ({item.sizeLabel}) ×{' '}
                          {item.qty}
                        </span>
                        <span className="font-bold text-espresso">
                          {(item.unitPrice * item.qty).toLocaleString('ar-EG')} {currency}
                        </span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-sand flex items-center justify-between font-extrabold text-sm text-espresso">
                      <span>الإجمالي</span>
                      <span>
                        {order.subtotal.toLocaleString('ar-EG')} {currency}
                      </span>
                    </div>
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
