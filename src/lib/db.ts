import { Pool } from 'pg';
import crypto from 'crypto';
import { DEFAULT_SITE_SETTINGS, INITIAL_PERFUMES } from './defaults';
import { hashPassword, verifyPasswordHash } from './auth';
import type {
  CustomRequestStatus,
  CustomScentRequest,
  OrderRecord,
  OrderStatus,
  Perfume,
  SiteSettings,
} from './types';

declare global {
  var __moodPgPool: Pool | undefined;
  var __moodDbReadyPromise: Promise<void> | undefined;
}

function getConnectionString(): string {
  const url = process.env.DATABASE_URL || process.env.DIRECT_DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  return url;
}

export function getPool(): Pool {
  if (!global.__moodPgPool) {
    global.__moodPgPool = new Pool({
      connectionString: getConnectionString(),
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
    });
  }
  return global.__moodPgPool;
}

export async function ensureSchemaAndSeed(forceDirect = false): Promise<void> {
  if (!forceDirect && global.__moodDbReadyPromise) {
    return global.__moodDbReadyPromise;
  }

  const run = async () => {
    const connStr = getConnectionString();
    const pool = forceDirect
      ? new Pool({ connectionString: connStr, ssl: { rejectUnauthorized: false }, max: 3 })
      : getPool();

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS site_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS perfumes (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          english_name TEXT NOT NULL DEFAULT '',
          tagline TEXT NOT NULL DEFAULT '',
          description TEXT NOT NULL DEFAULT '',
          mood TEXT NOT NULL DEFAULT 'هادئ',
          category TEXT NOT NULL DEFAULT 'للجنسين',
          accent TEXT NOT NULL DEFAULT 'espresso',
          price_30ml INTEGER NOT NULL DEFAULT 450,
          price_50ml INTEGER NOT NULL DEFAULT 750,
          old_price_30ml INTEGER,
          old_price_50ml INTEGER,
          available_30ml BOOLEAN NOT NULL DEFAULT TRUE,
          available_50ml BOOLEAN NOT NULL DEFAULT TRUE,
          top_note TEXT NOT NULL DEFAULT '',
          heart_note TEXT NOT NULL DEFAULT '',
          base_note TEXT NOT NULL DEFAULT '',
          concentration TEXT NOT NULL DEFAULT 'Extrait de Parfum 30%',
          longevity TEXT NOT NULL DEFAULT '10 - 12 ساعة',
          sillage TEXT NOT NULL DEFAULT 'فوحان قوي',
          image_url TEXT NOT NULL DEFAULT '/images/hero-noir.jpg',
          is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
          in_stock BOOLEAN NOT NULL DEFAULT TRUE,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          order_code TEXT UNIQUE NOT NULL,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          customer_city TEXT NOT NULL,
          customer_address TEXT NOT NULL DEFAULT '',
          gift_note TEXT NOT NULL DEFAULT '',
          gift_box_requested BOOLEAN NOT NULL DEFAULT FALSE,
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          subtotal INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'new',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS media_assets (
          id TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          data BYTEA NOT NULL,
          size_bytes INTEGER NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS admin_config (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS custom_requests (
          id TEXT PRIMARY KEY,
          request_code TEXT UNIQUE NOT NULL,
          scent_name TEXT NOT NULL,
          inspiration_brand TEXT NOT NULL DEFAULT '',
          scent_notes TEXT NOT NULL DEFAULT '',
          mood_preference TEXT NOT NULL DEFAULT 'مسائي',
          preferred_size TEXT NOT NULL DEFAULT '50ml',
          gift_box_requested BOOLEAN NOT NULL DEFAULT FALSE,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          customer_city TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'new',
          admin_note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      // Seed default site settings if missing
      const settingsRes = await pool.query(`SELECT key FROM site_settings WHERE key = 'main'`);
      if (settingsRes.rowCount === 0) {
        await pool.query(
          `INSERT INTO site_settings (key, value) VALUES ('main', $1::jsonb)`,
          [JSON.stringify(DEFAULT_SITE_SETTINGS)]
        );
      }

      // Seed initial perfumes if table is empty
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM perfumes`);
      if ((countRes.rows[0]?.cnt ?? 0) === 0) {
        for (const item of INITIAL_PERFUMES) {
          const id = `perf-${crypto.randomUUID().slice(0, 8)}`;
          await pool.query(
            `INSERT INTO perfumes (
              id, slug, name, english_name, tagline, description,
              mood, category, accent, price_30ml, price_50ml,
              old_price_30ml, old_price_50ml, available_30ml, available_50ml,
              top_note, heart_note, base_note, concentration, longevity, sillage,
              image_url, is_featured, is_bestseller, in_stock, sort_order
            ) VALUES (
              $1, $2, $3, $4, $5, $6,
              $7, $8, $9, $10, $11,
              $12, $13, $14, $15,
              $16, $17, $18, $19, $20, $21,
              $22, $23, $24, $25, $26
            )`,
            [
              id,
              item.slug,
              item.name,
              item.englishName,
              item.tagline,
              item.description,
              item.mood,
              item.category,
              item.accent,
              item.price30ml,
              item.price50ml,
              item.oldPrice30ml,
              item.oldPrice50ml,
              item.available30ml,
              item.available50ml,
              item.topNote,
              item.heartNote,
              item.baseNote,
              item.concentration,
              item.longevity,
              item.sillage,
              item.imageUrl,
              item.isFeatured,
              item.isBestseller,
              item.inStock,
              item.sortOrder,
            ]
          );
        }
      }

      // Seed admin password hash if missing
      const adminRes = await pool.query(`SELECT value FROM admin_config WHERE key = 'password_hash'`);
      if (adminRes.rowCount === 0) {
        const defaultPass = process.env.ADMIN_PASSWORD || 'MoodAdmin2026!';
        const hashed = hashPassword(defaultPass);
        await pool.query(
          `INSERT INTO admin_config (key, value) VALUES ('password_hash', $1)`,
          [hashed]
        );
      }
    } finally {
      if (forceDirect) {
        await pool.end();
      }
    }
  };

  if (forceDirect) {
    await run();
    return;
  }

  global.__moodDbReadyPromise = run().catch((err) => {
    global.__moodDbReadyPromise = undefined;
    throw err;
  });
  return global.__moodDbReadyPromise;
}

function mapPerfumeRow(row: Record<string, unknown>): Perfume {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    englishName: String(row.english_name || ''),
    tagline: String(row.tagline || ''),
    description: String(row.description || ''),
    mood: String(row.mood || 'هادئ'),
    category: String(row.category || 'للجنسين'),
    accent: (row.accent as Perfume['accent']) || 'espresso',
    price30ml: Number(row.price_30ml || 0),
    price50ml: Number(row.price_50ml || 0),
    oldPrice30ml: row.old_price_30ml != null ? Number(row.old_price_30ml) : null,
    oldPrice50ml: row.old_price_50ml != null ? Number(row.old_price_50ml) : null,
    available30ml: Boolean(row.available_30ml),
    available50ml: Boolean(row.available_50ml),
    topNote: String(row.top_note || ''),
    heartNote: String(row.heart_note || ''),
    baseNote: String(row.base_note || ''),
    concentration: String(row.concentration || ''),
    longevity: String(row.longevity || ''),
    sillage: String(row.sillage || ''),
    imageUrl: String(row.image_url || '/images/hero-noir.jpg'),
    isFeatured: Boolean(row.is_featured),
    isBestseller: Boolean(row.is_bestseller),
    inStock: Boolean(row.in_stock),
    sortOrder: Number(row.sort_order || 0),
    createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : undefined,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`SELECT value FROM site_settings WHERE key = 'main'`);
  if (res.rowCount === 0) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...(res.rows[0].value as Partial<SiteSettings>),
  };
}

export async function updateSiteSettings(nextSettings: SiteSettings): Promise<SiteSettings> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const merged = { ...DEFAULT_SITE_SETTINGS, ...nextSettings };
  await pool.query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('main', $1::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [JSON.stringify(merged)]
  );
  return merged;
}

export async function getPerfumes(): Promise<Perfume[]> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(
    `SELECT * FROM perfumes ORDER BY sort_order ASC, created_at DESC`
  );
  return res.rows.map(mapPerfumeRow);
}

export async function createPerfume(
  input: Omit<Perfume, 'id' | 'slug' | 'createdAt' | 'updatedAt'> & { slug?: string }
): Promise<Perfume> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const id = `perf-${crypto.randomUUID().slice(0, 8)}`;
  const baseSlug = (input.slug || input.englishName || input.name || id)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '') || id;
  const slug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;

  const res = await pool.query(
    `INSERT INTO perfumes (
      id, slug, name, english_name, tagline, description,
      mood, category, accent, price_30ml, price_50ml,
      old_price_30ml, old_price_50ml, available_30ml, available_50ml,
      top_note, heart_note, base_note, concentration, longevity, sillage,
      image_url, is_featured, is_bestseller, in_stock, sort_order
    ) VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11,
      $12, $13, $14, $15,
      $16, $17, $18, $19, $20, $21,
      $22, $23, $24, $25, $26
    ) RETURNING *`,
    [
      id,
      slug,
      input.name,
      input.englishName,
      input.tagline,
      input.description,
      input.mood,
      input.category,
      input.accent,
      Math.max(1, Math.round(input.price30ml)),
      Math.max(1, Math.round(input.price50ml)),
      input.oldPrice30ml ? Math.round(input.oldPrice30ml) : null,
      input.oldPrice50ml ? Math.round(input.oldPrice50ml) : null,
      input.available30ml,
      input.available50ml,
      input.topNote,
      input.heartNote,
      input.baseNote,
      input.concentration,
      input.longevity,
      input.sillage,
      input.imageUrl || '/images/hero-noir.jpg',
      input.isFeatured,
      input.isBestseller,
      input.inStock,
      input.sortOrder ?? 0,
    ]
  );

  return mapPerfumeRow(res.rows[0]);
}

export async function updatePerfume(
  id: string,
  input: Partial<Omit<Perfume, 'id' | 'slug' | 'createdAt' | 'updatedAt'>>
): Promise<Perfume | null> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const existingRes = await pool.query(`SELECT * FROM perfumes WHERE id = $1`, [id]);
  if (existingRes.rowCount === 0) return null;
  const current = mapPerfumeRow(existingRes.rows[0]);
  const merged = { ...current, ...input };

  const res = await pool.query(
    `UPDATE perfumes SET
      name = $2,
      english_name = $3,
      tagline = $4,
      description = $5,
      mood = $6,
      category = $7,
      accent = $8,
      price_30ml = $9,
      price_50ml = $10,
      old_price_30ml = $11,
      old_price_50ml = $12,
      available_30ml = $13,
      available_50ml = $14,
      top_note = $15,
      heart_note = $16,
      base_note = $17,
      concentration = $18,
      longevity = $19,
      sillage = $20,
      image_url = $21,
      is_featured = $22,
      is_bestseller = $23,
      in_stock = $24,
      sort_order = $25,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *`,
    [
      id,
      merged.name,
      merged.englishName,
      merged.tagline,
      merged.description,
      merged.mood,
      merged.category,
      merged.accent,
      Math.max(1, Math.round(merged.price30ml)),
      Math.max(1, Math.round(merged.price50ml)),
      merged.oldPrice30ml ? Math.round(merged.oldPrice30ml) : null,
      merged.oldPrice50ml ? Math.round(merged.oldPrice50ml) : null,
      merged.available30ml,
      merged.available50ml,
      merged.topNote,
      merged.heartNote,
      merged.baseNote,
      merged.concentration,
      merged.longevity,
      merged.sillage,
      merged.imageUrl,
      merged.isFeatured,
      merged.isBestseller,
      merged.inStock,
      merged.sortOrder,
    ]
  );

  return mapPerfumeRow(res.rows[0]);
}

export async function deletePerfume(id: string): Promise<boolean> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`DELETE FROM perfumes WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function createOrder(
  input: Omit<OrderRecord, 'id' | 'orderCode' | 'status' | 'createdAt'>
): Promise<OrderRecord> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const id = `ord-${crypto.randomUUID().slice(0, 10)}`;
  const orderCode = `MOOD-${Math.floor(1000 + Math.random() * 9000)}`;

  const res = await pool.query(
    `INSERT INTO orders (
      id, order_code, customer_name, customer_phone, customer_city,
      customer_address, gift_note, gift_box_requested, items, subtotal, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, 'new')
    RETURNING *`,
    [
      id,
      orderCode,
      input.customerName,
      input.customerPhone,
      input.customerCity,
      input.customerAddress,
      input.giftNote,
      input.giftBoxRequested,
      JSON.stringify(input.items),
      Math.max(0, Math.round(input.subtotal)),
    ]
  );

  const row = res.rows[0];
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerCity: String(row.customer_city),
    customerAddress: String(row.customer_address || ''),
    giftNote: String(row.gift_note || ''),
    giftBoxRequested: Boolean(row.gift_box_requested),
    items: row.items || [],
    subtotal: Number(row.subtotal || 0),
    status: (row.status as OrderStatus) || 'new',
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function getOrders(): Promise<OrderRecord[]> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 200`);
  return res.rows.map((row) => ({
    id: String(row.id),
    orderCode: String(row.order_code),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerCity: String(row.customer_city),
    customerAddress: String(row.customer_address || ''),
    giftNote: String(row.gift_note || ''),
    giftBoxRequested: Boolean(row.gift_box_requested),
    items: row.items || [],
    subtotal: Number(row.subtotal || 0),
    status: (row.status as OrderStatus) || 'new',
    createdAt: new Date(String(row.created_at)).toISOString(),
  }));
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<OrderRecord | null> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(
    `UPDATE orders SET status = $2 WHERE id = $1 RETURNING *`,
    [id, status]
  );
  if (res.rowCount === 0) return null;
  const row = res.rows[0];
  return {
    id: String(row.id),
    orderCode: String(row.order_code),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerCity: String(row.customer_city),
    customerAddress: String(row.customer_address || ''),
    giftNote: String(row.gift_note || ''),
    giftBoxRequested: Boolean(row.gift_box_requested),
    items: row.items || [],
    subtotal: Number(row.subtotal || 0),
    status: (row.status as OrderStatus) || 'new',
    createdAt: new Date(String(row.created_at)).toISOString(),
  };
}

export async function deleteOrder(id: string): Promise<boolean> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`DELETE FROM orders WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function saveMediaAsset(
  filename: string,
  mimeType: string,
  buffer: Buffer
): Promise<string> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const id = `med-${crypto.randomUUID().slice(0, 12)}`;
  await pool.query(
    `INSERT INTO media_assets (id, filename, mime_type, data, size_bytes)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, filename, mimeType, buffer, buffer.length]
  );
  return `/api/media/${id}`;
}

export async function getMediaAsset(
  id: string
): Promise<{ mimeType: string; data: Buffer; filename: string } | null> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(
    `SELECT mime_type, data, filename FROM media_assets WHERE id = $1`,
    [id]
  );
  if (res.rowCount === 0) return null;
  return {
    mimeType: String(res.rows[0].mime_type),
    data: res.rows[0].data as Buffer,
    filename: String(res.rows[0].filename),
  };
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`SELECT value FROM admin_config WHERE key = 'password_hash'`);
  if (res.rowCount === 0) {
    const envPass = process.env.ADMIN_PASSWORD || 'MoodAdmin2026!';
    return password === envPass;
  }
  return verifyPasswordHash(password, String(res.rows[0].value));
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const hashed = hashPassword(newPassword);
  await pool.query(
    `INSERT INTO admin_config (key, value, updated_at)
     VALUES ('password_hash', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [hashed]
  );
}

function mapCustomRequestRow(row: Record<string, unknown>): CustomScentRequest {
  return {
    id: String(row.id),
    requestCode: String(row.request_code),
    scentName: String(row.scent_name),
    inspirationBrand: String(row.inspiration_brand || ''),
    scentNotes: String(row.scent_notes || ''),
    moodPreference: String(row.mood_preference || 'مسائي'),
    preferredSize:
      row.preferred_size === '30ml' || row.preferred_size === 'both'
        ? row.preferred_size
        : '50ml',
    giftBoxRequested: Boolean(row.gift_box_requested),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    customerCity: String(row.customer_city),
    notes: String(row.notes || ''),
    status: (row.status as CustomRequestStatus) || 'new',
    adminNote: String(row.admin_note || ''),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : undefined,
  };
}

export async function createCustomScentRequest(
  input: Omit<CustomScentRequest, 'id' | 'requestCode' | 'status' | 'adminNote' | 'createdAt' | 'updatedAt'>
): Promise<CustomScentRequest> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const id = `creq-${crypto.randomUUID().slice(0, 10)}`;
  const requestCode = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;

  const res = await pool.query(
    `INSERT INTO custom_requests (
      id, request_code, scent_name, inspiration_brand, scent_notes,
      mood_preference, preferred_size, gift_box_requested,
      customer_name, customer_phone, customer_city, notes, status, admin_note
    ) VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8,
      $9, $10, $11, $12, 'new', ''
    ) RETURNING *`,
    [
      id,
      requestCode,
      input.scentName,
      input.inspirationBrand,
      input.scentNotes,
      input.moodPreference,
      input.preferredSize,
      input.giftBoxRequested,
      input.customerName,
      input.customerPhone,
      input.customerCity,
      input.notes,
    ]
  );

  return mapCustomRequestRow(res.rows[0]);
}

export async function getCustomScentRequests(): Promise<CustomScentRequest[]> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(
    `SELECT * FROM custom_requests ORDER BY created_at DESC LIMIT 200`
  );
  return res.rows.map(mapCustomRequestRow);
}

export async function updateCustomScentRequest(
  id: string,
  input: { status?: CustomRequestStatus; adminNote?: string }
): Promise<CustomScentRequest | null> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const existing = await pool.query(`SELECT * FROM custom_requests WHERE id = $1`, [id]);
  if (existing.rowCount === 0) return null;
  const current = mapCustomRequestRow(existing.rows[0]);

  const res = await pool.query(
    `UPDATE custom_requests
     SET status = $2, admin_note = $3, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.status ?? current.status,
      input.adminNote !== undefined ? input.adminNote : current.adminNote,
    ]
  );
  return mapCustomRequestRow(res.rows[0]);
}

export async function deleteCustomScentRequest(id: string): Promise<boolean> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const res = await pool.query(`DELETE FROM custom_requests WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function lookupOrderOrRequestByCode(code: string): Promise<
  | {
      type: 'order';
      code: string;
      status: string;
      customerName: string;
      subtotal: number;
      createdAt: string;
      summary: string;
    }
  | {
      type: 'custom_request';
      code: string;
      status: string;
      customerName: string;
      adminNote: string;
      createdAt: string;
      summary: string;
    }
  | null
> {
  await ensureSchemaAndSeed();
  const pool = getPool();
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const ordRes = await pool.query(
    `SELECT order_code, status, customer_name, subtotal, items, created_at
     FROM orders
     WHERE UPPER(order_code) = $1
     LIMIT 1`,
    [normalized]
  );
  if ((ordRes.rowCount ?? 0) > 0) {
    const r = ordRes.rows[0];
    const items = Array.isArray(r.items) ? r.items : [];
    const summary = items
      .map((i: { name?: string; sizeLabel?: string; qty?: number }) => `${i.name || ''} (${i.sizeLabel || ''}) × ${i.qty || 1}`)
      .join(' • ');
    return {
      type: 'order',
      code: String(r.order_code),
      status: String(r.status),
      customerName: String(r.customer_name),
      subtotal: Number(r.subtotal || 0),
      createdAt: new Date(String(r.created_at)).toISOString(),
      summary,
    };
  }

  const reqRes = await pool.query(
    `SELECT request_code, status, customer_name, scent_name, preferred_size, admin_note, created_at
     FROM custom_requests
     WHERE UPPER(request_code) = $1
     LIMIT 1`,
    [normalized]
  );
  if ((reqRes.rowCount ?? 0) > 0) {
    const r = reqRes.rows[0];
    return {
      type: 'custom_request',
      code: String(r.request_code),
      status: String(r.status),
      customerName: String(r.customer_name),
      adminNote: String(r.admin_note || ''),
      createdAt: new Date(String(r.created_at)).toISOString(),
      summary: `${String(r.scent_name)} (${String(r.preferred_size)})`,
    };
  }

  return null;
}
