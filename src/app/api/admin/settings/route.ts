import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSiteSettings, updateSiteSettings } from '@/lib/db';
import type { SiteSettings } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json({ error: 'تعذر تحميل الإعدادات' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as { settings?: SiteSettings };
    if (!body.settings || typeof body.settings !== 'object') {
      return NextResponse.json({ error: 'بيانات الإعدادات غير صالحة' }, { status: 400 });
    }

    // Clean whatsapp number to digits only
    const cleanedWhatsapp = String(body.settings.whatsappNumber || '').replace(/\D/g, '');
    const updated = await updateSiteSettings({
      ...body.settings,
      whatsappNumber: cleanedWhatsapp || '201000000000',
    });

    revalidatePath('/');
    revalidatePath('/admin');
    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json({ error: 'تعذر حفظ الإعدادات' }, { status: 500 });
  }
}
