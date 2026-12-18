import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/db';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const settings = await getSiteSettings().catch(() => DEFAULT_SITE_SETTINGS);
    const { searchParams } = new URL(req.url);
    const clientBuild = Number(searchParams.get('build') || '0');
    const latestBuild = Number(settings.appBuildNumber || 1);

    return NextResponse.json({
      enabled: settings.appEnabled,
      appName: settings.appName,
      version: settings.appVersion,
      buildNumber: latestBuild,
      apkUrl: settings.appApkUrl,
      releaseNotes: settings.appReleaseNotes,
      forceBanner: settings.appForceUpdateBanner,
      iconUrl: settings.appIconUrl,
      hasUpdate: clientBuild > 0 && latestBuild > clientBuild,
    });
  } catch (error) {
    console.error('App release endpoint error:', error);
    return NextResponse.json({ error: 'Unable to fetch release info' }, { status: 500 });
  }
}
