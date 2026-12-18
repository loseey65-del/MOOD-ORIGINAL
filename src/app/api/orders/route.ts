import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { createOrder, getOrders, getPerfumes } from '@/lib/db';
import type { CartItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const orders = await getOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json({ error: 'تعذر تحميل الطلبات' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      customerName?: string;
      customerPhone?: string;
      customerCity?: string;
      customerAddress?: string;
      giftNote?: string;
      giftBoxRequested?: boolean;
      items?: Array<{ perfumeId: string; size: '30ml' | '50ml'; qty: number }>;
    };

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const customerCity = String(body.customerCity || '').trim();
    const customerAddress = String(body.customerAddress || '').trim();
    const giftNote = String(body.giftNote || '').trim();
    const giftBoxRequested = Boolean(body.giftBoxRequested);
    const requestedItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !customerCity) {
      return NextResponse.json(
        { error: 'يرجى إدخال الاسم ورقم الهاتف والمحافظة' },
        { status: 400 }
      );
    }

    if (requestedItems.length === 0) {
      return NextResponse.json({ error: 'حقيبة التسوق فارغة' }, { status: 400 });
    }

    const catalog = await getPerfumes();
    const hydratedItems: CartItem[] = [];
    let subtotal = 0;

    for (const reqItem of requestedItems) {
      const product = catalog.find((p) => p.id === reqItem.perfumeId);
      if (!product) continue;
      const size: '30ml' | '50ml' = reqItem.size === '30ml' ? '30ml' : '50ml';
      const unitPrice = size === '30ml' ? product.price30ml : product.price50ml;
      const qty = Math.max(1, Math.min(50, Math.round(Number(reqItem.qty) || 1)));
      subtotal += unitPrice * qty;
      hydratedItems.push({
        perfumeId: product.id,
        name: product.name,
        englishName: product.englishName,
        size,
        sizeLabel: size === '30ml' ? '30 مل' : '50 مل',
        unitPrice,
        qty,
        imageUrl: product.imageUrl,
        accent: product.accent,
      });
    }

    if (hydratedItems.length === 0) {
      return NextResponse.json({ error: 'لم يتم العثور على منتجات صالحة في الطلب' }, { status: 400 });
    }

    const order = await createOrder({
      customerName,
      customerPhone,
      customerCity,
      customerAddress,
      giftNote,
      giftBoxRequested,
      items: hydratedItems,
      subtotal,
    });

    revalidatePath('/admin');
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء تسجيل الطلب' }, { status: 500 });
  }
}
