import type { MetadataRoute } from 'next';
import { getSiteSettings } from '@/lib/db';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getSiteSettings().catch(() => DEFAULT_SITE_SETTINGS);
  const iconSrc = settings.appIconUrl || '/images/app-icon.png';

  return {
    name: `${settings.brandName} — ${settings.brandTagline}`,
    short_name: 'MOOD',
    description: settings.heroSubtitle,
    start_url: '/?source=pwa',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: settings.primaryColor || '#0D0914',
    theme_color: settings.primaryColor || '#0D0914',
    orientation: 'portrait',
    icons: [
      {
        src: iconSrc,
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: iconSrc,
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
