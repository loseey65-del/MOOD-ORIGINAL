import type { Metadata } from 'next';
import { Amiri, Cairo, Playfair_Display } from 'next/font/google';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { getSiteSettings } from '@/lib/db';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
});

const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-playfair',
});

export async function generateMetadata(): Promise<Metadata> {
  let settings = DEFAULT_SITE_SETTINGS;
  try {
    settings = await getSiteSettings();
  } catch {
    settings = DEFAULT_SITE_SETTINGS;
  }

  const title = `${settings.brandName} — ${settings.brandTagline}`;
  const description = settings.heroSubtitle;

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || 'https://mood-original.vercel.app'
    ),
    title,
    description,
    icons: {
      icon: '/images/app-icon.jpg',
      apple: '/images/app-icon.jpg',
    },
    manifest: '/manifest.webmanifest',
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'ar_EG',
      images: [
        {
          url: settings.heroImageUrl || '/images/hero-noir.jpg',
          width: 1200,
          height: 630,
          alt: settings.brandName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [settings.heroImageUrl || '/images/hero-noir.jpg'],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${amiri.variable} ${playfair.variable}`}
    >
      <body className="antialiased selection:bg-gold/30 selection:text-espresso">
        {children}
      </body>
    </html>
  );
}
