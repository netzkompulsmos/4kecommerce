import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { CUSTOMER_COOKIE, hashPassword, signToken } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name ?? '').trim();
    const username = String(body.username ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!name || !username || !email || password.length < 6) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Name, username, email, and a password (min 6 chars) are required',
        },
        { status: 400 }
      );
    }

    const existing = await query<RowDataPacket[]>(
      'SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1',
      [username, email]
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { ok: false, error: 'Username or email already registered' },
        { status: 409 }
      );
    }

    const hashed = await hashPassword(password);
    const result = await query<ResultSetHeader>(
      `INSERT INTO users (username, password, name, email)
       VALUES (?, ?, ?, ?)`,
      [username, hashed, name, email]
    );

    const sessionUser = {
      id: result.insertId,
      name,
      email,
      username,
      profile_picture: null,
    };

    const token = await signToken(sessionUser);
    const response = NextResponse.json(
      { ok: true, user: sessionUser },
      { status: 201 }
    );
    response.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error('POST /api/auth/register error:', error);
    return NextResponse.json(
      { ok: false, error: 'Registration failed' },
      { status: 500 }
    );
  }
}
