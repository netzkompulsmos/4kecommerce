import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getCustomerSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  try {
    const accountId = session.accountId || session.id;
    const rows = await query<RowDataPacket[]>(
      `SELECT so.id, so.product_id, so.product_name, so.customer_name, so.phone_number,
              so.location, so.quantity, so.unit_price, so.order_reference, so.payment_method,
              so.status, so.payment_status, so.discount_amount, so.customer_delivery_status,
              so.admin_delivery_confirmed_at, so.created_at, p.image AS product_image
       FROM sales_orders so
       LEFT JOIN products p ON p.id = so.product_id
       WHERE so.account_id = ?
       ORDER BY so.created_at DESC
       LIMIT 100`,
      [accountId]
    );

    return NextResponse.json({ ok: true, orders: rows });
  } catch (error) {
    console.error('GET /api/customer-orders error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load orders' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const orderId = Number(body.order_id);
    const action = String(body.action ?? '');
    const accountId = session.accountId || session.id;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid order id' },
        { status: 400 }
      );
    }

    if (action === 'confirm_received') {
      await query<ResultSetHeader>(
        `UPDATE sales_orders
         SET customer_delivery_status = 'success',
             customer_received_at = NOW()
         WHERE id = ? AND account_id = ?`,
        [orderId, accountId]
      );
      await query<ResultSetHeader>(
        `INSERT INTO sales_order_history (order_id, event_type, new_value, note, actor)
         VALUES (?, 'customer_delivery', 'success', 'Customer confirmed receipt', ?)`,
        [orderId, session.name]
      ).catch(() => {});
      return NextResponse.json({ ok: true, status: 'success' });
    }

    if (action === 'report_not_received') {
      await query<ResultSetHeader>(
        `UPDATE sales_orders
         SET customer_delivery_status = 'failed'
         WHERE id = ? AND account_id = ?`,
        [orderId, accountId]
      );
      await query<ResultSetHeader>(
        `INSERT INTO sales_order_history (order_id, event_type, new_value, note, actor)
         VALUES (?, 'customer_delivery', 'failed', 'Customer reported not received', ?)`,
        [orderId, session.name]
      ).catch(() => {});
      await query<ResultSetHeader>(
        `INSERT INTO admin_notifications (notification_type, title, message, target_url)
         VALUES ('delivery_issue', ?, ?, '/admin?tab=orders')`,
        [
          `Delivery Issue Reported (Order #${orderId})`,
          `${session.name} reported not receiving order #${orderId}.`,
        ]
      ).catch(() => {});
      return NextResponse.json({ ok: true, status: 'failed' });
    }

    return NextResponse.json(
      { ok: false, error: 'Unsupported action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('POST /api/customer-orders error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update delivery status' },
      { status: 500 }
    );
  }
}
