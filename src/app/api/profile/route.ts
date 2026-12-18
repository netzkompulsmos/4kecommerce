import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import {
  CUSTOMER_COOKIE,
  getCustomerSession,
  signToken,
} from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  try {
    const accountId = session.accountId || session.id;
    const rows = await query<RowDataPacket[]>(
      `SELECT id, name, email, profile_picture, local_avatar, cover_photo,
              bio, phone_number, sex, address, facebook_url, tiktok_url, created_at
       FROM account WHERE id = ? LIMIT 1`,
      [accountId]
    );

    if (rows.length === 0) {
      return NextResponse.json({
        ok: true,
        profile: {
          id: session.id,
          name: session.name,
          email: session.email,
          profile_picture: session.profile_picture || null,
          local_avatar: session.local_avatar || null,
          cover_photo: null,
          bio: '',
          phone_number: '',
          sex: '',
          address: '',
          facebook_url: '',
          tiktok_url: '',
        },
        cards: [],
      });
    }

    const cards = await query<RowDataPacket[]>(
      `SELECT id, card_brand AS brand, card_last4 AS last4,
              card_exp_month AS exp_month, card_exp_year AS exp_year, is_default
       FROM account_payment_methods
       WHERE account_id = ?
       ORDER BY is_default DESC, id DESC`,
      [accountId]
    ).catch(() => []);

    return NextResponse.json({
      ok: true,
      profile: rows[0],
      cards,
    });
  } catch (error) {
    console.error('GET /api/profile error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load profile' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const accountId = session.accountId || session.id;
    const name = String(body.name ?? '').trim().slice(0, 100);
    const phoneNumber = String(body.phone_number ?? '').trim().slice(0, 32);
    const sex = ['male', 'female', 'other', ''].includes(String(body.sex ?? ''))
      ? String(body.sex ?? '')
      : '';
    const address = String(body.address ?? '').trim().slice(0, 300);
    const bio = String(body.bio ?? '').trim().slice(0, 500);
    const facebookUrl = String(body.facebook_url ?? '').trim().slice(0, 255);
    const tiktokUrl = String(body.tiktok_url ?? '').trim().slice(0, 255);

    if (!name) {
      return NextResponse.json(
        { ok: false, error: 'Name is required' },
        { status: 400 }
      );
    }

    await query<ResultSetHeader>(
      `UPDATE account
       SET name = ?, phone_number = ?, sex = ?, address = ?, bio = ?, facebook_url = ?, tiktok_url = ?
       WHERE id = ?`,
      [
        name,
        phoneNumber || null,
        sex || null,
        address || null,
        bio || null,
        facebookUrl || null,
        tiktokUrl || null,
        accountId,
      ]
    );

    const updatedSession = { ...session, name };
    const token = await signToken(updatedSession, '30d');
    const response = NextResponse.json({ ok: true, name });
    response.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    console.error('PATCH /api/profile error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update profile' },
      { status: 500 }
    );
  }
}
