import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { createCustomScentRequest, getCustomScentRequests } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const requests = await getCustomScentRequests();
    return NextResponse.json({ requests });
  } catch (error) {
    console.error('Get custom requests error:', error);
    return NextResponse.json({ error: 'تعذر تحميل طلبات التركيب الخاص' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      scentName?: string;
      inspirationBrand?: string;
      scentNotes?: string;
      moodPreference?: string;
      preferredSize?: '30ml' | '50ml' | 'both';
      giftBoxRequested?: boolean;
      customerName?: string;
      customerPhone?: string;
      customerCity?: string;
      notes?: string;
    };

    const scentName = String(body.scentName || '').trim();
    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const customerCity = String(body.customerCity || '').trim() || 'القاهرة';

    if (!scentName) {
      return NextResponse.json(
        { error: 'يرجى كتابة اسم العطر أو وصف الرائحة المطلوبة' },
        { status: 400 }
      );
    }

    if (!customerName || !customerPhone) {
      return NextResponse.json(
        { error: 'يرجى إدخال اسمك ورقم الهاتف للتواصل معك عبر واتساب' },
        { status: 400 }
      );
    }

    const preferredSize: '30ml' | '50ml' | 'both' =
      body.preferredSize === '30ml' || body.preferredSize === 'both'
        ? body.preferredSize
        : '50ml';

    const requestRecord = await createCustomScentRequest({
      scentName,
      inspirationBrand: String(body.inspirationBrand || '').trim(),
      scentNotes: String(body.scentNotes || '').trim(),
      moodPreference: String(body.moodPreference || 'مسائي').trim(),
      preferredSize,
      giftBoxRequested: Boolean(body.giftBoxRequested),
      customerName,
      customerPhone,
      customerCity,
      notes: String(body.notes || '').trim(),
    });

    revalidatePath('/admin');
    return NextResponse.json({ request: requestRecord }, { status: 201 });
  } catch (error) {
    console.error('Create custom request error:', error);
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تسجيل طلبك، يرجى المحاولة مرة أخرى' },
      { status: 500 }
    );
  }
}
