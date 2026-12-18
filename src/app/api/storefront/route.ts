import { NextResponse } from 'next/server';
import { getPerfumes, getSiteSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [settings, perfumes] = await Promise.all([getSiteSettings(), getPerfumes()]);
    return NextResponse.json({ settings, perfumes });
  } catch (error) {
    console.error('Storefront API error:', error);
    return NextResponse.json({ error: 'تعذر تحميل بيانات المتجر' }, { status: 500 });
  }
}
