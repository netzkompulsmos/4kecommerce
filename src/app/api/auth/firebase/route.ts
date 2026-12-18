import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import {
  ADMIN_COOKIE,
  CUSTOMER_COOKIE,
  parsePermissions,
  signToken,
} from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const idToken = String(body.idToken ?? '').trim();
    const apiKey = process.env.FIREBASE_API_KEY || '';

    if (!idToken || !apiKey) {
      return NextResponse.json(
        { ok: false, error: 'Missing Firebase idToken or API key' },
        { status: 400 }
      );
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { ok: false, error: 'Invalid Firebase token' },
        { status: 401 }
      );
    }

    const verifyData = await verifyRes.json();
    const fbUser = verifyData?.users?.[0];
    if (!fbUser || !fbUser.localId || !fbUser.email) {
      return NextResponse.json(
        { ok: false, error: 'Unable to verify Google account' },
        { status: 401 }
      );
    }

    const googleId = String(fbUser.localId);
    const email = String(fbUser.email).toLowerCase().trim();
    const displayName = String(
      fbUser.displayName || email.split('@')[0] || 'Customer'
    ).slice(0, 100);
    const photoUrl = fbUser.photoUrl ? String(fbUser.photoUrl).slice(0, 255) : null;

    // Upsert into `account` table
    const existing = await query<RowDataPacket[]>(
      `SELECT id, name, email, profile_picture, local_avatar, is_active
       FROM account
       WHERE google_id = ? OR email = ?
       LIMIT 1`,
      [googleId, email]
    );

    let accountId: number;
    let finalName = displayName;
    let localAvatar: string | null = null;
    let profilePicture = photoUrl;

    if (existing.length > 0) {
      if (existing[0].is_active === 0) {
        return NextResponse.json(
          { ok: false, error: 'Your account has been disabled by an administrator.' },
          { status: 403 }
        );
      }
      accountId = Number(existing[0].id);
      finalName = String(existing[0].name || displayName);
      localAvatar = existing[0].local_avatar
        ? String(existing[0].local_avatar)
        : null;
      profilePicture =
        photoUrl ||
        (existing[0].profile_picture ? String(existing[0].profile_picture) : null);

      await query<ResultSetHeader>(
        `UPDATE account
         SET google_id = ?, profile_picture = COALESCE(?, profile_picture)
         WHERE id = ?`,
        [googleId, photoUrl, accountId]
      );
    } else {
      const insertRes = await query<ResultSetHeader>(
        `INSERT INTO account (google_id, name, email, profile_picture)
         VALUES (?, ?, ?, ?)`,
        [googleId, displayName, email, photoUrl]
      );
      accountId = insertRes.insertId;
    }

    const ip = request.headers.get('x-forwarded-for') || '127.0.0.1';
    const ua = (request.headers.get('user-agent') || '').slice(0, 255);
    const sessionToken = crypto.randomBytes(32).toString('hex');

    await query<ResultSetHeader>(
      `INSERT INTO account_sessions (account_id, session_token, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [accountId, sessionToken]
    ).catch(() => {});

    await query<ResultSetHeader>(
      `INSERT INTO account_login_history (account_id, ip_address, user_agent, login_method)
       VALUES (?, ?, ?, 'google')`,
      [accountId, ip, ua]
    ).catch(() => {});

    const sessionUser = {
      id: accountId,
      accountId,
      name: finalName,
      email,
      profile_picture: profilePicture,
      local_avatar: localAvatar,
    };

    const customerJwt = await signToken(sessionUser, '30d');
    const response = NextResponse.json({
      ok: true,
      user: sessionUser,
      isAdmin: false,
    });

    response.cookies.set(CUSTOMER_COOKIE, customerJwt, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    // Check if this Google email is also an authorized Admin
    const envAdminEmails = (process.env.ADMIN_GOOGLE_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    let matchedAdmin: RowDataPacket | null = null;
    const googleAdminRows = await query<RowDataPacket[]>(
      `SELECT a.id, a.username, a.role, a.permissions, a.is_active
       FROM admin_google_accounts aga
       JOIN admins a ON a.id = aga.admin_id
       WHERE LOWER(aga.google_email) = ? AND a.is_active = 1
       LIMIT 1`,
      [email]
    ).catch(() => []);

    if (googleAdminRows.length > 0) {
      matchedAdmin = googleAdminRows[0];
    } else if (envAdminEmails.includes(email)) {
      const fallbackAdmins = await query<RowDataPacket[]>(
        `SELECT id, username, role, permissions, is_active
         FROM admins WHERE role = 'admin' AND is_active = 1 ORDER BY id ASC LIMIT 1`
      ).catch(() => []);
      if (fallbackAdmins.length > 0) {
        matchedAdmin = fallbackAdmins[0];
      }
    }

    if (matchedAdmin) {
      const adminPayload = {
        id: Number(matchedAdmin.id),
        username: String(matchedAdmin.username),
        role: String(matchedAdmin.role || 'admin'),
        permissions: parsePermissions(matchedAdmin.permissions),
      };
      const adminJwt = await signToken(adminPayload, '1d');
      response.cookies.set(ADMIN_COOKIE, adminJwt, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24,
      });
      await query<ResultSetHeader>(
        `INSERT INTO admin_audit_log (actor_id, actor_username, action, ip_address)
         VALUES (?, ?, 'google_login', ?)`,
        [adminPayload.id, adminPayload.username, ip]
      ).catch(() => {});

      return NextResponse.json(
        { ok: true, user: sessionUser, isAdmin: true },
        { headers: response.headers }
      );
    }

    return response;
  } catch (error) {
    console.error('POST /api/auth/firebase error:', error);
    return NextResponse.json(
      { ok: false, error: 'Google sign-in failed' },
      { status: 500 }
    );
  }
}
