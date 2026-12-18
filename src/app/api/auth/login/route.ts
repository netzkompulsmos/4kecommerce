import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CUSTOMER_COOKIE, signToken, verifyPassword } from '@/lib/auth';
import type { RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body.identifier ?? body.email ?? body.username ?? '').trim();
    const password = String(body.password ?? '');

    if (!identifier || !password) {
      return NextResponse.json(
        { ok: false, error: 'Username/email and password are required' },
        { status: 400 }
      );
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, username, password, name, email, profile_picture
       FROM users
       WHERE username = ? OR email = ?
       LIMIT 1`,
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const user = rows[0];
    const valid = await verifyPassword(password, String(user.password ?? ''));
    if (!valid) {
      return NextResponse.json(
        { ok: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const sessionUser = {
      id: Number(user.id),
      name: String(user.name || user.username || 'Customer'),
      email: String(user.email || ''),
      username: user.username ? String(user.username) : null,
      profile_picture: user.profile_picture ? String(user.profile_picture) : null,
    };

    const token = await signToken(sessionUser);
    const response = NextResponse.json({ ok: true, user: sessionUser });
    response.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error('POST /api/auth/login error:', error);
    return NextResponse.json(
      { ok: false, error: 'Login failed' },
      { status: 500 }
    );
  }
}
