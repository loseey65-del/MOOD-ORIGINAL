import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateAdminPassword, verifyAdminPassword } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف' },
        { status: 400 }
      );
    }

    const ok = await verifyAdminPassword(currentPassword);
    if (!ok) {
      return NextResponse.json({ error: 'كلمة المرور الحالية غير صحيحة' }, { status: 400 });
    }

    await updateAdminPassword(newPassword);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'تعذر تحديث كلمة المرور' }, { status: 500 });
  }
}
