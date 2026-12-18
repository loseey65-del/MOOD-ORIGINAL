import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, signSessionToken } from '@/lib/auth';
import { verifyAdminPassword } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { password?: string };
    const password = String(body.password || '');

    if (!password) {
      return NextResponse.json({ error: 'يرجى إدخال كلمة المرور' }, { status: 400 });
    }

    const isValid = await verifyAdminPassword(password);
    if (!isValid) {
      return NextResponse.json({ error: 'كلمة المرور غير صحيحة' }, { status: 401 });
    }

    const now = Date.now();
    const token = signSessionToken({
      role: 'admin',
      iat: now,
      exp: now + 1000 * 60 * 60 * 24 * 7, // 7 days
    });

    const isHttps =
      req.headers.get('x-forwarded-proto') === 'https' || req.url.startsWith('https://');

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الدخول' }, { status: 500 });
  }
}
