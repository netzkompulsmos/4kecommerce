import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const rows = await query<RowDataPacket[]>(
      'SELECT id, name, email, message, created_at FROM messages ORDER BY created_at DESC LIMIT 100'
    );
    return NextResponse.json({ ok: true, messages: rows });
  } catch (error) {
    console.error('GET /api/messages error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load messages' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim();
    const message = String(body.message ?? '').trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { ok: false, error: 'Name, email, and message are required' },
        { status: 400 }
      );
    }

    const result = await query<ResultSetHeader>(
      'INSERT INTO messages (name, email, message) VALUES (?, ?, ?)',
      [name, email, message]
    );

    return NextResponse.json(
      { ok: true, id: result.insertId },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/messages error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to send message' },
      { status: 500 }
    );
  }
}
