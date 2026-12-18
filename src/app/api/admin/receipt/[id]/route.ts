import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { getPrivateReceiptDir } from '@/lib/receipts';
import type { RowDataPacket } from 'mysql2';

export async function GET(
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
    const rows = await query<RowDataPacket[]>(
      'SELECT receipt_filename, receipt_mime, receipt_data FROM sales_orders WHERE id = ? LIMIT 1',
      [Number(id)]
    );
    if (rows.length === 0 || (!rows[0].receipt_filename && !rows[0].receipt_data)) {
      return NextResponse.json(
        { ok: false, error: 'Receipt not found' },
        { status: 404 }
      );
    }

    const mime = String(rows[0].receipt_mime || 'application/octet-stream');

    if (rows[0].receipt_data) {
      const buf = Buffer.from(String(rows[0].receipt_data), 'base64');
      return new NextResponse(buf, {
        headers: {
          'Content-Type': mime,
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const stored = String(rows[0].receipt_filename);

    if (/^https?:\/\//i.test(stored)) {
      const remoteRes = await fetch(stored);
      if (!remoteRes.ok) {
        return NextResponse.json(
          { ok: false, error: 'Remote receipt unavailable' },
          { status: 404 }
        );
      }
      const data = await remoteRes.arrayBuffer();
      return new NextResponse(data, {
        headers: {
          'Content-Type': mime,
          'Content-Disposition': 'inline',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const safeName = path.basename(stored);
    const filePath = path.join(/*turbopackIgnore: true*/ getPrivateReceiptDir(), safeName);
    const data = await fs.readFile(filePath);

    return new NextResponse(data, {
      headers: {
        'Content-Type': mime,
        'Content-Disposition': `inline; filename="${safeName}"`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Receipt file unavailable' },
      { status: 404 }
    );
  }
}
