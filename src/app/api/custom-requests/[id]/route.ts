import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteCustomScentRequest, updateCustomScentRequest } from '@/lib/db';
import type { CustomRequestStatus } from '@/lib/types';

const ALLOWED_STATUSES: CustomRequestStatus[] = [
  'new',
  'sourcing',
  'ready',
  'contacted',
  'completed',
  'unavailable',
];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      status?: CustomRequestStatus;
      adminNote?: string;
    };

    if (body.status && !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'حالة غير صالحة' }, { status: 400 });
    }

    const updated = await updateCustomScentRequest(id, {
      status: body.status,
      adminNote: body.adminNote,
    });
    if (!updated) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ request: updated });
  } catch (error) {
    console.error('Update custom request error:', error);
    return NextResponse.json({ error: 'تعذر تحديث الطلب' }, { status: 500 });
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
    const ok = await deleteCustomScentRequest(id);
    if (!ok) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete custom request error:', error);
    return NextResponse.json({ error: 'تعذر حذف الطلب' }, { status: 500 });
  }
}
