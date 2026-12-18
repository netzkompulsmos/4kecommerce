import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { getPrivateReceiptDir } from '@/lib/receipts';
import { sendOrderToTelegram } from '@/lib/telegram';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const orderId = Number(id);
    const rows = await query<RowDataPacket[]>(
      'SELECT * FROM sales_orders WHERE id = ? LIMIT 1',
      [orderId]
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    const order = rows[0];
    const orderRef = String(order.order_reference || `#${orderId}`);
    const total = Math.max(
      0,
      Number(order.unit_price) * Number(order.quantity) -
        Number(order.discount_amount || 0)
    );

    let receiptBuffer: Buffer | undefined;
    let receiptNameForTg: string | undefined;
    if (order.receipt_data) {
      receiptBuffer = Buffer.from(String(order.receipt_data), 'base64');
      receiptNameForTg = order.receipt_filename
        ? path.basename(String(order.receipt_filename))
        : `receipt_${orderId}.jpg`;
    } else if (order.receipt_filename) {
      const stored = String(order.receipt_filename);
      receiptNameForTg = path.basename(stored);
      try {
        if (/^https?:\/\//i.test(stored)) {
          const r = await fetch(stored);
          if (r.ok) receiptBuffer = Buffer.from(await r.arrayBuffer());
        } else {
          receiptBuffer = await fs.readFile(
            path.join(/*turbopackIgnore: true*/ getPrivateReceiptDir(), receiptNameForTg)
          );
        }
      } catch {
        // receipt file optional if missing
      }
    }

    const result = await sendOrderToTelegram({
      orderReference: orderRef,
      customerName: String(order.customer_name),
      phoneNumber: String(order.phone_number),
      location: String(order.location),
      paymentMethod: String(order.payment_method || 'online'),
      itemsSummary: `• ${order.product_name} x${order.quantity} ($${total.toFixed(2)})`,
      total,
      receiptBuffer,
      receiptFilename: receiptNameForTg,
      receiptMime: order.receipt_mime ? String(order.receipt_mime) : undefined,
    });

    if (!result.sent) {
      return NextResponse.json(
        { ok: false, error: result.error || 'Failed to send to Telegram' },
        { status: 502 }
      );
    }

    await query<ResultSetHeader>(
      `INSERT INTO sales_order_history (order_id, event_type, note, actor)
       VALUES (?, 'telegram_sent', 'Order sent to Telegram bot by admin', ?)`,
      [orderId, admin.username]
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/admin/orders/[id]/telegram error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to send order to Telegram' },
      { status: 500 }
    );
  }
}
