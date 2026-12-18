import { NextResponse } from 'next/server';
import { lookupOrderOrRequestByCode } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = String(searchParams.get('code') || '').trim();
    if (!code) {
      return NextResponse.json({ error: 'يرجى إدخال كود الطلب أو الطلب الخاص' }, { status: 400 });
    }
    const result = await lookupOrderOrRequestByCode(code);
    if (!result) {
      return NextResponse.json({ error: 'لم يتم العثور على طلب بهذا الكود' }, { status: 404 });
    }
    return NextResponse.json({ result });
  } catch (error) {
    console.error('Track lookup error:', error);
    return NextResponse.json({ error: 'تعذر البحث عن الطلب حالياً' }, { status: 500 });
  }
}
