import { NextResponse } from 'next/server';
import { getSiteSettings } from '@/lib/db';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const settings = await getSiteSettings().catch(() => DEFAULT_SITE_SETTINGS);
    const { searchParams } = new URL(req.url);
    const clientBuild = Number(searchParams.get('build') || '0');
    const targetApp = searchParams.get('app') === 'admin' ? 'admin' : 'customer';

    const latestBuild =
      targetApp === 'admin'
        ? Math.max(Number(settings.adminAppBuildNumber || 6), DEFAULT_SITE_SETTINGS.adminAppBuildNumber)
        : Math.max(Number(settings.appBuildNumber || 6), DEFAULT_SITE_SETTINGS.appBuildNumber);

    const version =
      targetApp === 'admin'
        ? settings.adminAppVersion || DEFAULT_SITE_SETTINGS.adminAppVersion
        : settings.appVersion || DEFAULT_SITE_SETTINGS.appVersion;

    const apkUrl =
      targetApp === 'admin'
        ? settings.adminAppApkUrl || DEFAULT_SITE_SETTINGS.adminAppApkUrl
        : settings.appApkUrl || DEFAULT_SITE_SETTINGS.appApkUrl;

    const releaseNotes =
      targetApp === 'admin'
        ? settings.adminAppReleaseNotes || DEFAULT_SITE_SETTINGS.adminAppReleaseNotes
        : settings.appReleaseNotes || DEFAULT_SITE_SETTINGS.appReleaseNotes;

    return NextResponse.json({
      enabled: settings.appEnabled,
      target: targetApp,
      appName: targetApp === 'admin' ? 'MOOD Admin' : settings.appName,
      version,
      buildNumber: latestBuild,
      apkUrl,
      releaseNotes,
      forceBanner: settings.appForceUpdateBanner,
      iconUrl: settings.appIconUrl,
      hasUpdate: clientBuild > 0 && latestBuild > clientBuild,
    });
  } catch (error) {
    console.error('App release endpoint error:', error);
    return NextResponse.json({ error: 'Unable to fetch release info' }, { status: 500 });
  }
}
