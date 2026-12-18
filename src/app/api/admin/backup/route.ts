import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { RowDataPacket } from 'mysql2';

export async function GET() {
  const admin = await getAdminSession();
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json(
      { ok: false, error: 'Admin access required' },
      { status: 403 }
    );
  }

  try {
    const tablesRows = await query<RowDataPacket[]>('SHOW TABLES');
    const tables = tablesRows.map((r) => String(Object.values(r)[0]));
    const dump: Record<string, unknown[]> = {};

    for (const table of tables) {
      if (!/^[a-zA-Z0-9_]+$/.test(table)) continue;
      const rows = await query<RowDataPacket[]>(`SELECT * FROM \`${table}\``);
      dump[table] = rows;
    }

    const payload = JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        exported_by: admin.username,
        tables: dump,
      },
      null,
      2
    );

    return new NextResponse(payload, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="4kecommerce-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    console.error('GET /api/admin/backup error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to export database backup' },
      { status: 500 }
    );
  }
}
