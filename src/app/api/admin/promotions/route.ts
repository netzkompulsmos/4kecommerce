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
    const coupons = await query<RowDataPacket[]>(
      'SELECT * FROM discount_coupons ORDER BY id DESC'
    );
    return NextResponse.json({ ok: true, coupons });
  } catch (error) {
    console.error('GET /api/admin/promotions error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load coupons' },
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
    const action = String(body.action ?? 'save_coupon');

    if (action === 'toggle_coupon') {
      const id = Number(body.id);
      await query<ResultSetHeader>(
        'UPDATE discount_coupons SET is_active = NOT is_active WHERE id = ?',
        [id]
      );
      const rows = await query<RowDataPacket[]>(
        'SELECT coupon_code, discount_type, discount_value, is_active FROM discount_coupons WHERE id = ? LIMIT 1',
        [id]
      );
      if (rows.length > 0 && rows[0].is_active) {
        const c = rows[0];
        const disc =
          c.discount_type === 'percent'
            ? `${Number(c.discount_value)}%`
            : `$${Number(c.discount_value).toFixed(2)}`;
        await query<ResultSetHeader>(
          'INSERT INTO store_announcements (title, message, target_account_id, is_active) VALUES (?, ?, NULL, 1)',
          [
            `🎁 ប្រូម៉ូសិនពិសេស: ${c.coupon_code}`,
            `ប្រើកូដ ${c.coupon_code} ដើម្បីទទួលបានការបញ្ចុះតម្លៃ ${disc} ឥឡូវនេះ!`,
          ]
        ).catch(() => {});
      }
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete_coupon') {
      const id = Number(body.id);
      await query<ResultSetHeader>('DELETE FROM discount_coupons WHERE id = ?', [
        id,
      ]);
      return NextResponse.json({ ok: true });
    }

    const code = String(body.coupon_code ?? '').trim().toUpperCase();
    const discountType = body.discount_type === 'fixed' ? 'fixed' : 'percent';
    const discountValue = Number(body.discount_value ?? 0);
    const minSubtotal = Number(body.minimum_subtotal ?? 0);
    const maxUses =
      body.max_uses !== '' && body.max_uses !== null && body.max_uses !== undefined
        ? Number(body.max_uses)
        : null;
    const expiresAt = body.expires_at ? String(body.expires_at) : null;

    if (!code || discountValue <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Valid coupon code and discount value required' },
        { status: 400 }
      );
    }

    await query<ResultSetHeader>(
      `INSERT INTO discount_coupons
       (coupon_code, discount_type, discount_value, minimum_subtotal, max_uses, expires_at, is_active, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         discount_type = VALUES(discount_type),
         discount_value = VALUES(discount_value),
         minimum_subtotal = VALUES(minimum_subtotal),
         max_uses = VALUES(max_uses),
         expires_at = VALUES(expires_at)`,
      [code, discountType, discountValue, minSubtotal, maxUses, expiresAt, admin.id]
    );

    const discLabel =
      discountType === 'percent'
        ? `${discountValue}%`
        : `$${discountValue.toFixed(2)}`;
    await query<ResultSetHeader>(
      'INSERT INTO store_announcements (title, message, target_account_id, is_active) VALUES (?, ?, NULL, 1)',
      [
        `🏷️ កូដបញ្ចុះតម្លៃថ្មី: ${code}`,
        `ទទួលបានការបញ្ចុះតម្លៃ ${discLabel} ដោយប្រើកូដ "${code}" នៅពេល Checkout!`,
      ]
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/admin/promotions error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to save coupon' },
      { status: 500 }
    );
  }
}
