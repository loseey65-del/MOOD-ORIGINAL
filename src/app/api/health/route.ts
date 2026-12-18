import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    return NextResponse.json({ ok: true, database: 'connected' });
  } catch (error) {
    console.error('Healthcheck error:', error);
    return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
  }
}
