import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminAuthenticated } from '@/lib/auth';
import { deletePerfume, updatePerfume } from '@/lib/db';
import type { Perfume } from '@/lib/types';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Partial<Perfume>;
    const updated = await updatePerfume(id, body);
    if (!updated) {
      return NextResponse.json({ error: 'العطر غير موجود' }, { status: 404 });
    }
    revalidatePath('/');
    revalidatePath('/admin');
    return NextResponse.json({ perfume: updated });
  } catch (error) {
    console.error('Update perfume error:', error);
    return NextResponse.json({ error: 'تعذر تحديث العطر' }, { status: 500 });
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
    const deleted = await deletePerfume(id);
    if (!deleted) {
      return NextResponse.json({ error: 'العطر غير موجود' }, { status: 404 });
    }
    revalidatePath('/');
    revalidatePath('/admin');
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete perfume error:', error);
    return NextResponse.json({ error: 'تعذر حذف العطر' }, { status: 500 });
  }
}
