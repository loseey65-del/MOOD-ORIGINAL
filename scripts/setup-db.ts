import { readFileSync } from 'fs';
import path from 'path';
import { ensureSchemaAndSeed, getPerfumes, getSiteSettings, updateSiteSettings } from '../src/lib/db';

// Load .env manually when run via tsx CLI
function loadEnv() {
  try {
    const envPath = path.join(process.cwd(), '.env');
    const content = readFileSync(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // ignore if .env is not present
  }
}

async function main() {
  loadEnv();
  console.log('Connecting to Supabase PostgreSQL...');
  await ensureSchemaAndSeed(true);
  const currentSettings = await getSiteSettings();
  if (currentSettings.appIconUrl !== '/images/app-icon.png' || currentSettings.appBuildNumber < 4) {
    await updateSiteSettings({
      ...currentSettings,
      appName: 'MOOD | PARFUMS',
      appVersion: '2.0.0',
      appBuildNumber: 4,
      appIconUrl: '/images/app-icon.png',
      appReleaseNotes:
        'إصدار MOOD 2.0 الفاخر: أيقونة موود للعطور، تصميم عالمي متكامل، تتبع الطلبات، وتطبيق مستقل للإدارة.',
    });
  }
  const settings = await getSiteSettings();
  const perfumes = await getPerfumes();
  console.log(`Database setup complete!`);
  console.log(`- Brand: ${settings.brandName}`);
  console.log(`- Perfumes seeded: ${perfumes.length}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Database setup failed:', err);
  process.exit(1);
});
