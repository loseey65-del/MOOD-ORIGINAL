import { isAdminAuthenticated } from '@/lib/auth';
import {
  getCustomScentRequests,
  getOrders,
  getPerfumes,
  getSiteSettings,
} from '@/lib/db';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import type {
  CustomScentRequest,
  OrderRecord,
  Perfume,
  SiteSettings,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  let settings: SiteSettings = DEFAULT_SITE_SETTINGS;
  let perfumes: Perfume[] = [];
  let orders: OrderRecord[] = [];
  let customRequests: CustomScentRequest[] = [];

  try {
    settings = await getSiteSettings();
    if (authenticated) {
      [perfumes, orders, customRequests] = await Promise.all([
        getPerfumes(),
        getOrders(),
        getCustomScentRequests(),
      ]);
    }
  } catch (err) {
    console.error('Admin page load error:', err);
  }

  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      initialSettings={settings}
      initialPerfumes={perfumes}
      initialOrders={orders}
      initialCustomRequests={customRequests}
    />
  );
}
