import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, hashPassword, verifyPassword } from '@/lib/auth';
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
    const admins = await query<RowDataPacket[]>(
      'SELECT id, username, role, permissions, is_active FROM admins ORDER BY id ASC'
    );
    const googleAccounts = await query<RowDataPacket[]>(
      `SELECT aga.id, aga.admin_id, aga.google_email AS email, a.username
       FROM admin_google_accounts aga
       JOIN admins a ON a.id = aga.admin_id
       ORDER BY aga.id DESC`
    ).catch(() => []);
    const auditLogs = await query<RowDataPacket[]>(
      `SELECT id, actor_username, action, target_admin_id, ip_address, created_at
       FROM admin_audit_log
       ORDER BY created_at DESC
       LIMIT 50`
    ).catch(() => []);

    return NextResponse.json({
      ok: true,
      admins,
      googleAccounts,
      auditLogs,
    });
  } catch (error) {
    console.error('GET /api/admin/security error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load security data' },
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
    const action = String(body.action ?? '');

    if (action === 'change_password') {
      const currentPw = String(body.current_password ?? '');
      const newPw = String(body.new_password ?? '');
      if (newPw.length < 8) {
        return NextResponse.json(
          { ok: false, error: 'New password must be at least 8 characters' },
          { status: 400 }
        );
      }
      const rows = await query<RowDataPacket[]>(
        'SELECT password FROM admins WHERE id = ? LIMIT 1',
        [admin.id]
      );
      if (
        rows.length === 0 ||
        !(await verifyPassword(currentPw, String(rows[0].password)))
      ) {
        return NextResponse.json(
          { ok: false, error: 'Current password is incorrect' },
          { status: 400 }
        );
      }
      const hashed = await hashPassword(newPw);
      await query<ResultSetHeader>(
        'UPDATE admins SET password = ? WHERE id = ?',
        [hashed, admin.id]
      );
      await query<ResultSetHeader>(
        `INSERT INTO admin_audit_log (actor_id, actor_username, action)
         VALUES (?, ?, 'password_changed')`,
        [admin.id, admin.username]
      ).catch(() => {});
      return NextResponse.json({ ok: true });
    }

    if (admin.role !== 'admin') {
      return NextResponse.json(
        { ok: false, error: 'Only super-admins can manage accounts' },
        { status: 403 }
      );
    }

    if (action === 'create_admin') {
      const username = String(body.username ?? '').trim();
      const password = String(body.password ?? '');
      const role = body.role === 'staff' ? 'staff' : 'admin';
      const permissions = Array.isArray(body.permissions) ? body.permissions : [];

      if (!username || password.length < 8) {
        return NextResponse.json(
          { ok: false, error: 'Username and password (min 8 chars) required' },
          { status: 400 }
        );
      }

      const hashed = await hashPassword(password);
      const res = await query<ResultSetHeader>(
        `INSERT INTO admins (username, password, role, permissions, is_active)
         VALUES (?, ?, ?, ?, 1)`,
        [username, hashed, role, JSON.stringify(permissions)]
      );
      await query<ResultSetHeader>(
        `INSERT INTO admin_audit_log (actor_id, actor_username, action, target_admin_id)
         VALUES (?, ?, 'admin_created', ?)`,
        [admin.id, admin.username, res.insertId]
      ).catch(() => {});
      return NextResponse.json({ ok: true, id: res.insertId });
    }

    if (action === 'toggle_admin') {
      const targetId = Number(body.id);
      if (targetId === admin.id) {
        return NextResponse.json(
          { ok: false, error: 'Cannot disable your own account' },
          { status: 400 }
        );
      }
      await query<ResultSetHeader>(
        'UPDATE admins SET is_active = NOT is_active WHERE id = ?',
        [targetId]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_google_account') {
      const adminId = Number(body.admin_id || admin.id);
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!email) {
        return NextResponse.json(
          { ok: false, error: 'Email is required' },
          { status: 400 }
        );
      }
      await query<ResultSetHeader>(
        'INSERT INTO admin_google_accounts (admin_id, google_email) VALUES (?, ?)',
        [adminId, email]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === 'remove_google_account') {
      await query<ResultSetHeader>(
        'DELETE FROM admin_google_accounts WHERE id = ?',
        [Number(body.id)]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { ok: false, error: 'Unknown action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('POST /api/admin/security error:', error);
    return NextResponse.json(
      { ok: false, error: 'Security operation failed' },
      { status: 500 }
    );
  }
}
