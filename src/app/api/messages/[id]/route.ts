import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { ResultSetHeader } from 'mysql2';

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    await query<ResultSetHeader>('DELETE FROM messages WHERE id = ?', [
      Number(id),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/messages/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to delete message' },
      { status: 500 }
    );
  }
}
