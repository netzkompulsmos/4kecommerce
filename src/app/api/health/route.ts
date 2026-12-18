import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const [countRow] = await query<RowDataPacket[]>(
      'SELECT COUNT(*) AS productCount FROM products'
    );
    return NextResponse.json({
      ok: true,
      database: 'connected',
      productCount: Number(countRow?.productCount ?? 0),
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      { ok: false, error: 'Database connection failed' },
      { status: 500 }
    );
  }
}
