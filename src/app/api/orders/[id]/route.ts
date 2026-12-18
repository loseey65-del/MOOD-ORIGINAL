import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteOrder, updateOrderStatus } from '@/lib/db';
import type { OrderStatus } from '@/lib/types';

const ALLOWED_STATUSES: OrderStatus[] = ['new', 'confirmed', 'shipping', 'delivered', 'cancelled'];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const body = (await req.json()) as { status?: OrderStatus };
    if (!body.status || !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة' }, { status: 400 });
    }
    const order = await updateOrderStatus(id, body.status);
    if (!order) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (error) {
    console.error('Update order status error:', error);
    return NextResponse.json({ error: 'تعذر تحديث حالة الطلب' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const deleted = await deleteOrder(id);
    if (!deleted) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete order error:', error);
    return NextResponse.json({ error: 'تعذر حذف الطلب' }, { status: 500 });
  }
}
