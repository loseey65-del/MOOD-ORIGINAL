import { readFileSync, existsSync } from 'fs';
import path from 'path';
import { getPool, getSiteSettings, updateSiteSettings } from '../src/lib/db';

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
    // ignore
  }
}

async function main() {
  loadEnv();
  const pool = getPool();
  const optDir =
    'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\955b86be-2e5c-4e17-8e62-27a05ad1d8e8\\scratch\\opt_media';

  const ids = [
    'med-6ff2e662-93f',
    'med-8a1223f5-cc1',
    'med-fcbcddcc-811',
    'med-d53f921d-313',
    'med-bd3fe702-6d1',
  ];

  for (const id of ids) {
    const filePath = path.join(optDir, `${id}.jpg`);
    if (!existsSync(filePath)) continue;
    const buf = readFileSync(filePath);
    const res = await pool.query(
      `UPDATE media_assets SET data = $2, size_bytes = $3, mime_type = 'image/jpeg' WHERE id = $1`,
      [id, buf, buf.length]
    );
    console.log(`Updated ${id}: rows=${res.rowCount}, size=${buf.length} bytes`);
  }

  const cur = await getSiteSettings();
  await updateSiteSettings({
    ...cur,
    appName: 'MOOD | PARFUMS',
    appVersion: '2.2.0',
    appBuildNumber: 6,
    appIconUrl: '/images/app-icon.png',
    appReleaseNotes:
      'تحديث MOOD 2.2: تسريع عرض الصور، تحسين التفاصيل، وتحديث تلقائي من داخل التطبيق.',
    adminAppVersion: '2.2.0',
    adminAppBuildNumber: 6,
    adminAppApkUrl:
      'https://github.com/loseey65-del/MOOD-ORIGINAL/releases/latest/download/MOOD-Admin.apk',
    adminAppReleaseNotes:
      'تحديث MOOD Admin 2.2: معاينة ورفع الصور من المعرض، حفظ الصور، وتحديث تلقائي.',
  });

  console.log('Supabase media and v2.2.0 settings updated.');
  await pool.end();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
