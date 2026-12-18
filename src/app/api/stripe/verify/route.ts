import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { pool, query } from '@/lib/db';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: 'Stripe is not configured' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const sessionId = String(body.session_id ?? '').trim();
    if (!sessionId) {
      return NextResponse.json(
        { ok: false, error: 'session_id is required' },
        { status: 400 }
      );
    }

    const existing = await query<RowDataPacket[]>(
      'SELECT order_reference FROM sales_orders WHERE payment_transaction_id = ? LIMIT 1',
      [sessionId]
    );
    if (existing.length > 0) {
      return NextResponse.json({
        ok: true,
        already_recorded: true,
        order_reference: existing[0].order_reference,
      });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return NextResponse.json(
        { ok: false, error: 'Payment not completed yet' },
        { status: 400 }
      );
    }

    const meta = session.metadata || {};
    const items: Array<{ id: number; qty: number }> = JSON.parse(
      meta.items_json || '[]'
    );
    const accountId = meta.account_id ? Number(meta.account_id) : null;
    const customerName = meta.customer_name || 'Stripe Customer';
    const phoneNumber = meta.phone_number || '';
    const phoneNormalized = phoneNumber.replace(/[^0-9+]/g, '');
    const location = meta.location || '';
    const orderReference = `STR-${Date.now().toString(36).toUpperCase()}`;
    const totalPaid = Number(session.amount_total ?? 0) / 100;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const it of items) {
        const [prodRows] = await conn.execute<RowDataPacket[]>(
          'SELECT id, name, price, cost_price, stock FROM products WHERE id = ? FOR UPDATE',
          [it.id]
        );
        if (prodRows.length === 0) continue;
        const p = prodRows[0];
        const newStock = Math.max(0, Number(p.stock) - it.qty);
        await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [
          newStock,
          it.id,
        ]);

        const [res] = await conn.execute<ResultSetHeader>(
          `INSERT INTO sales_orders
           (product_id, account_id, product_name, customer_name, phone_number, phone_normalized, location,
            quantity, unit_price, unit_cost, order_reference, payment_method, status, payment_status,
            payment_transaction_id, paid_amount, inventory_reserved)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stripe', 'Paid', 'verified', ?, ?, 1)`,
          [
            p.id,
            accountId,
            p.name,
            customerName,
            phoneNumber,
            phoneNormalized,
            location,
            it.qty,
            Number(p.price ?? 0),
            p.cost_price !== null ? Number(p.cost_price) : null,
            orderReference,
            sessionId,
            totalPaid,
          ]
        );

        await conn.execute(
          `INSERT INTO sales_order_history (order_id, event_type, new_value, transaction_id, amount, actor)
           VALUES (?, 'payment_verified', 'Paid', ?, ?, 'Stripe')`,
          [res.insertId, sessionId, totalPaid]
        );
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return NextResponse.json({
      ok: true,
      order_reference: orderReference,
      total: totalPaid,
    });
  } catch (error) {
    console.error('POST /api/stripe/verify error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to verify Stripe payment' },
      { status: 500 }
    );
  }
}
