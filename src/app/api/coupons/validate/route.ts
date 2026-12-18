import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const code = String(body.code ?? '').trim().toUpperCase();
    const subtotal = Number(body.subtotal ?? 0);

    if (!code) {
      return NextResponse.json(
        { ok: false, error: 'Coupon code is required' },
        { status: 400 }
      );
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, coupon_code, discount_type, discount_value, minimum_subtotal,
              max_uses, uses_count, starts_at, expires_at, is_active
       FROM discount_coupons
       WHERE coupon_code = ?
       LIMIT 1`,
      [code]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid coupon code' },
        { status: 404 }
      );
    }

    const coupon = rows[0];
    const now = new Date();

    if (!coupon.is_active) {
      return NextResponse.json(
        { ok: false, error: 'This coupon is inactive' },
        { status: 400 }
      );
    }
    if (coupon.starts_at && new Date(coupon.starts_at) > now) {
      return NextResponse.json(
        { ok: false, error: 'This coupon is not active yet' },
        { status: 400 }
      );
    }
    if (coupon.expires_at && new Date(coupon.expires_at) < now) {
      return NextResponse.json(
        { ok: false, error: 'This coupon has expired' },
        { status: 400 }
      );
    }
    if (
      coupon.max_uses !== null &&
      Number(coupon.uses_count) >= Number(coupon.max_uses)
    ) {
      return NextResponse.json(
        { ok: false, error: 'Coupon usage limit reached' },
        { status: 400 }
      );
    }

    const minSubtotal = Number(coupon.minimum_subtotal ?? 0);
    if (subtotal < minSubtotal) {
      return NextResponse.json(
        {
          ok: false,
          error: `Minimum order subtotal of $${minSubtotal.toFixed(2)} required`,
        },
        { status: 400 }
      );
    }

    const discountValue = Number(coupon.discount_value);
    const discountAmount =
      coupon.discount_type === 'percent'
        ? Math.min(subtotal, (subtotal * discountValue) / 100)
        : Math.min(subtotal, discountValue);

    return NextResponse.json({
      ok: true,
      coupon: {
        id: Number(coupon.id),
        code: coupon.coupon_code,
        discount_type: coupon.discount_type,
        discount_value: discountValue,
        discount_amount: Number(discountAmount.toFixed(2)),
      },
    });
  } catch (error) {
    console.error('POST /api/coupons/validate error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to validate coupon' },
      { status: 500 }
    );
  }
}
