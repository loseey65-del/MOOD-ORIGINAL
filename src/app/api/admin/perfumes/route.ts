import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { createPerfume, getPerfumes } from '@/lib/db';
import type { Perfume } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const perfumes = await getPerfumes();
    return NextResponse.json({ perfumes });
  } catch (error) {
    console.error('Get perfumes error:', error);
    return NextResponse.json({ error: 'تعذر تحميل العطور' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Partial<Perfume>;
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'اسم العطر مطلوب' }, { status: 400 });
    }

    const perfume = await createPerfume({
      name: String(body.name).trim(),
      englishName: String(body.englishName || '').trim(),
      tagline: String(body.tagline || '').trim(),
      description: String(body.description || '').trim(),
      mood: String(body.mood || 'هادئ').trim(),
      category: String(body.category || 'للجنسين').trim(),
      accent: body.accent || 'espresso',
      price30ml: Number(body.price30ml) || 450,
      price50ml: Number(body.price50ml) || 750,
      oldPrice30ml: body.oldPrice30ml ? Number(body.oldPrice30ml) : null,
      oldPrice50ml: body.oldPrice50ml ? Number(body.oldPrice50ml) : null,
      available30ml: body.available30ml !== false,
      available50ml: body.available50ml !== false,
      topNote: String(body.topNote || '').trim(),
      heartNote: String(body.heartNote || '').trim(),
      baseNote: String(body.baseNote || '').trim(),
      concentration: String(body.concentration || 'Extrait de Parfum 30%').trim(),
      longevity: String(body.longevity || '10 - 12 ساعة').trim(),
      sillage: String(body.sillage || 'فوحان قوي').trim(),
      imageUrl: String(body.imageUrl || '/images/hero-noir.jpg').trim(),
      isFeatured: Boolean(body.isFeatured),
      isBestseller: Boolean(body.isBestseller),
      inStock: body.inStock !== false,
      sortOrder: Number(body.sortOrder) || 0,
    });

    revalidatePath('/');
    revalidatePath('/admin');
    return NextResponse.json({ perfume }, { status: 201 });
  } catch (error) {
    console.error('Create perfume error:', error);
    return NextResponse.json({ error: 'تعذر إضافة العطر' }, { status: 500 });
  }
}
