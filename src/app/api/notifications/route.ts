import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { getAdminSession, getCustomerSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

function makeRecipientKey(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

async function resolveAccountId(): Promise<number | null> {
  const customer = await getCustomerSession();
  if (!customer) return null;
  if (customer.accountId) return Number(customer.accountId);
  if (customer.email) {
    const rows = await query<RowDataPacket[]>(
      'SELECT id FROM account WHERE LOWER(email) = ? LIMIT 1',
      [customer.email.toLowerCase()]
    ).catch(() => []);
    if (rows.length > 0) return Number(rows[0].id);
  }
  return Number(customer.id) || null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const role = searchParams.get('role') || 'user';

  try {
    if (role === 'admin') {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json(
          { ok: false, error: 'Admin authentication required' },
          { status: 401 }
        );
      }

      const rows = await query<RowDataPacket[]>(
        `SELECT id, notification_type AS type, title, message, target_url AS link,
                CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END AS is_read, created_at
         FROM admin_notifications
         ORDER BY created_at DESC
         LIMIT 20`
      );
      const unreadCount = rows.filter((r) => !r.is_read).length;
      return NextResponse.json({
        ok: true,
        unread_count: unreadCount,
        notifications: rows,
      });
    }

    const accountId = await resolveAccountId();
    const recipientKey = makeRecipientKey(
      accountId ? `account:${accountId}` : 'guest:public'
    );

    const rows = await query<RowDataPacket[]>(
      `SELECT sa.id, sa.title, sa.message, sa.target_account_id, sa.created_at,
              CASE WHEN sar.announcement_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
       FROM store_announcements sa
       LEFT JOIN store_announcement_reads sar
         ON sar.announcement_id = sa.id AND sar.recipient_key = ?
       WHERE sa.is_active = 1
         AND (sa.target_account_id IS NULL OR sa.target_account_id = ?)
       ORDER BY sa.created_at DESC
       LIMIT 20`,
      [recipientKey, accountId ?? -1]
    );

    const unreadCount = rows.filter((r) => !r.is_read).length;
    return NextResponse.json({
      ok: true,
      unread_count: unreadCount,
      notifications: rows,
    });
  } catch (error) {
    console.error('GET /api/notifications error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load notifications' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const role = String(body.role ?? 'user');
    const action = String(body.action ?? 'mark_read');
    const id = body.id ? Number(body.id) : null;

    if (role === 'admin') {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json(
          { ok: false, error: 'Admin authentication required' },
          { status: 401 }
        );
      }

      if (action === 'mark_all_read') {
        await query<ResultSetHeader>(
          'UPDATE admin_notifications SET read_at = NOW() WHERE read_at IS NULL'
        );
      } else if (id) {
        await query<ResultSetHeader>(
          'UPDATE admin_notifications SET read_at = NOW() WHERE id = ?',
          [id]
        );
      }
      return NextResponse.json({ ok: true });
    }

    const accountId = await resolveAccountId();
    const recipientKey = makeRecipientKey(
      accountId ? `account:${accountId}` : 'guest:public'
    );

    if (action === 'mark_all_read') {
      await query<ResultSetHeader>(
        `INSERT IGNORE INTO store_announcement_reads (announcement_id, recipient_key)
         SELECT id, ? FROM store_announcements
         WHERE is_active = 1 AND (target_account_id IS NULL OR target_account_id = ?)`,
        [recipientKey, accountId ?? -1]
      );
    } else if (id) {
      await query<ResultSetHeader>(
        `INSERT IGNORE INTO store_announcement_reads (announcement_id, recipient_key)
         VALUES (?, ?)`,
        [id, recipientKey]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/notifications error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update notifications' },
      { status: 500 }
    );
  }
}
