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
    const accounts = await query<RowDataPacket[]>(
      `SELECT a.id, a.name, a.email, a.is_active, a.created_at,
              (SELECT COUNT(*) FROM account_sessions s WHERE s.account_id = a.id AND s.expires_at > NOW()) AS active_sessions,
              (SELECT MAX(alh.created_at) FROM account_login_history alh WHERE alh.account_id = a.id) AS last_login_at,
              (SELECT COUNT(*) FROM account_login_history alh WHERE alh.account_id = a.id) AS login_count
       FROM account a
       ORDER BY COALESCE(last_login_at, a.created_at) DESC
       LIMIT 200`
    ).catch(() => []);

    const summary = {
      totalUsers: accounts.length,
      activeUsers: accounts.filter(
        (a) => Number(a.is_active) === 1 && Number(a.active_sessions) > 0
      ).length,
      disabledUsers: accounts.filter((a) => Number(a.is_active) === 0).length,
    };

    const customers = await query<RowDataPacket[]>(
      `SELECT cp.phone_normalized, cp.phone_number, cp.customer_name, cp.notes, cp.is_blocked,
              COUNT(so.id) AS order_count,
              COALESCE(SUM(CASE WHEN so.status <> 'Cancelled' THEN (so.unit_price * so.quantity) - COALESCE(so.discount_amount, 0) ELSE 0 END), 0) AS total_spent,
              MAX(so.created_at) AS last_order_at
       FROM customer_profiles cp
       LEFT JOIN sales_orders so ON so.phone_normalized = cp.phone_normalized
       GROUP BY cp.phone_normalized, cp.phone_number, cp.customer_name, cp.notes, cp.is_blocked
       ORDER BY last_order_at DESC
       LIMIT 200`
    );

    const loginHistory = await query<RowDataPacket[]>(
      `SELECT alh.id, alh.account_id, alh.ip_address, alh.user_agent, alh.login_method, alh.created_at,
              a.name, a.email, a.phone_number
       FROM account_login_history alh
       JOIN account a ON a.id = alh.account_id
       ORDER BY alh.created_at DESC
       LIMIT 100`
    ).catch(() => []);

    return NextResponse.json({
      ok: true,
      summary,
      accounts,
      customers,
      loginHistory,
    });
  } catch (error) {
    console.error('GET /api/admin/customers error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load customers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? 'save_customer');

    if (action === 'toggle_account_active') {
      const accountId = Number(body.account_id);
      if (!Number.isInteger(accountId) || accountId <= 0) {
        return NextResponse.json(
          { ok: false, error: 'Invalid account_id' },
          { status: 400 }
        );
      }
      await query<ResultSetHeader>(
        'UPDATE account SET is_active = NOT is_active WHERE id = ?',
        [accountId]
      );
      await query<ResultSetHeader>(
        'DELETE FROM account_sessions WHERE account_id = ?',
        [accountId]
      ).catch(() => {});
      return NextResponse.json({ ok: true });
    }

    if (action === 'revoke_user_sessions') {
      const accountId = Number(body.account_id);
      await query<ResultSetHeader>(
        'DELETE FROM account_sessions WHERE account_id = ?',
        [accountId]
      );
      return NextResponse.json({ ok: true });
    }

    const phoneNormalized = String(body.phone_normalized ?? '').trim();
    const notes = String(body.notes ?? '').trim();
    const isBlocked = body.is_blocked ? 1 : 0;

    if (!phoneNormalized) {
      return NextResponse.json(
        { ok: false, error: 'phone_normalized is required' },
        { status: 400 }
      );
    }

    await query<ResultSetHeader>(
      `UPDATE customer_profiles
       SET notes = ?, is_blocked = ?
       WHERE phone_normalized = ?`,
      [notes || null, isBlocked, phoneNormalized]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/admin/customers error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update customer' },
      { status: 500 }
    );
  }
}
