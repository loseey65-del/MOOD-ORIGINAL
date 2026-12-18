import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { saveMediaAsset } from '@/lib/db';

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'لم يتم إرفاق ملف صورة' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'الملف المرفوع يجب أن يكون صورة' }, { status: 400 });
    }

    if (file.size > 3.5 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم الصورة يجب أن يكون أقل من 3.5 ميجابايت' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const url = await saveMediaAsset(file.name || 'image.webp', file.type, buffer);

    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    console.error('Media upload error:', error);
    return NextResponse.json({ error: 'تعذر رفع الصورة' }, { status: 500 });
  }
}
