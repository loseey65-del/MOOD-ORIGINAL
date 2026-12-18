import { getPerfumes, getSiteSettings } from '@/lib/db';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { StorefrontApp } from '@/components/storefront/StorefrontApp';
import type { Perfume, SiteSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let settings: SiteSettings = DEFAULT_SITE_SETTINGS;
  let perfumes: Perfume[] = [];

  try {
    [settings, perfumes] = await Promise.all([getSiteSettings(), getPerfumes()]);
  } catch (err) {
    console.error('Failed to load storefront data:', err);
  }

  return <StorefrontApp initialSettings={settings} initialPerfumes={perfumes} />;
}
