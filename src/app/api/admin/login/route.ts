import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ADMIN_COOKIE, parsePermissions, signToken, verifyPassword } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');

    if (!username || !password) {
      return NextResponse.json(
        { ok: false, error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, username, password, role, permissions, is_active
       FROM admins
       WHERE username = ?
       LIMIT 1`,
      [username]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return NextResponse.json(
        { ok: false, error: 'Invalid admin credentials' },
        { status: 401 }
      );
    }

    const admin = rows[0];
    const valid = await verifyPassword(password, String(admin.password ?? ''));
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: 'Invalid admin credentials' },
        { status: 401 }
      );
    }

    const sessionAdmin = {
      id: Number(admin.id),
      username: String(admin.username),
      role: String(admin.role || 'admin'),
      permissions: parsePermissions(admin.permissions),
    };

    await query<ResultSetHeader>(
      `INSERT INTO admin_audit_log (actor_id, actor_username, action, ip_address)
       VALUES (?, ?, 'login', ?)`,
      [
        sessionAdmin.id,
        sessionAdmin.username,
        request.headers.get('x-forwarded-for') || '127.0.0.1',
      ]
    ).catch(() => {});

    const token = await signToken(sessionAdmin, '1d');
    const response = NextResponse.json({ ok: true, admin: sessionAdmin });
    response.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    return response;
  } catch (error) {
    console.error('POST /api/admin/login error:', error);
    return NextResponse.json(
      { ok: false, error: 'Admin login failed' },
      { status: 500 }
    );
  }
}
