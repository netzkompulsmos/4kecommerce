import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { pool, query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { getPrivateReceiptDir } from '@/lib/receipts';
import { sendOrderToTelegram } from '@/lib/telegram';
import type { RowDataPacket } from 'mysql2';

export async function GET(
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

    const history = await query<RowDataPacket[]>(
      `SELECT id, event_type, old_value, new_value, note, transaction_id, amount, actor, created_at
       FROM sales_order_history
       WHERE order_id = ?
       ORDER BY created_at ASC`,
      [orderId]
    );

    return NextResponse.json({ ok: true, order: rows[0], history });
  } catch (error) {
    console.error('GET /api/admin/orders/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load order details' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  const conn = await pool.getConnection();
  try {
    const { id } = await context.params;
    const orderId = Number(id);
    const body = await request.json();
    const action = String(body.action ?? 'change_order_status');
    const customNote = String(body.note ?? '').trim();

    await conn.beginTransaction();
    const [existingRows] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM sales_orders WHERE id = ? FOR UPDATE',
      [orderId]
    );
    if (existingRows.length === 0) {
      await conn.rollback();
      return NextResponse.json(
        { ok: false, error: 'Order not found' },
        { status: 404 }
      );
    }
    const order = existingRows[0];
    const orderRef = String(order.order_reference || `#${orderId}`);
    let userNotifTitle = '';
    let userNotifMessage = '';

    if (action === 'verify_payment') {
      const txId = String(body.transaction_id ?? '').trim() || `TX-${Date.now()}`;
      const total = Math.max(
        0,
        Number(order.unit_price) * Number(order.quantity) -
          Number(order.discount_amount || 0)
      );
      await conn.execute(
        `UPDATE sales_orders
         SET status = 'Paid', payment_status = 'verified', payment_transaction_id = ?, paid_amount = ?
         WHERE id = ?`,
        [txId, total, orderId]
      );
      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, old_value, new_value, transaction_id, amount, actor)
         VALUES (?, 'payment_verified', ?, 'verified', ?, ?, ?)`,
        [orderId, order.payment_status, txId, total, admin.username]
      );
      userNotifTitle = `✅ ការទូទាត់ជោគជ័យ (${orderRef})`;
      userNotifMessage = `ការទូទាត់សម្រាប់ ${order.product_name} × ${order.quantity} ($${total.toFixed(2)}) ត្រូវបានផ្ទៀងផ្ទាត់។ ទំនិញនឹងរៀបចំដឹកជញ្ជូនទៅកាន់៖ ${order.location}។${customNote ? ` (${customNote})` : ''}`;
    } else if (action === 'reject_payment') {
      const note = customNote || 'ការទូទាត់មិនត្រឹមត្រូវ (Payment rejected)';
      await conn.execute(
        `UPDATE sales_orders SET payment_status = 'rejected' WHERE id = ?`,
        [orderId]
      );
      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, old_value, new_value, note, actor)
         VALUES (?, 'payment_rejected', ?, 'rejected', ?, ?)`,
        [orderId, order.payment_status, note, admin.username]
      );
      userNotifTitle = `❌ ការទូទាត់បរាជ័យ (${orderRef})`;
      userNotifMessage = `ការទូទាត់សម្រាប់ ${order.product_name} មិនត្រូវបានអនុម័តទេ។ មូលហេតុ៖ ${note}។ សូមទាក់ទងមកកាន់ជំនួយការ ឬផ្ញើវិក្កយបត្រឡើងវិញ។`;
    } else if (action === 'record_refund') {
      const refundAmount = Number(body.refund_amount ?? 0);
      const note = customNote || 'Refund issued';
      const orderTotal = Math.max(
        0,
        Number(order.unit_price) * Number(order.quantity) -
          Number(order.discount_amount || 0)
      );
      const nextPayStatus =
        refundAmount >= orderTotal ? 'refunded' : 'partially_refunded';
      await conn.execute(
        `UPDATE sales_orders SET payment_status = ?, refunded_amount = ? WHERE id = ?`,
        [nextPayStatus, refundAmount, orderId]
      );
      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, old_value, new_value, note, amount, actor)
         VALUES (?, 'refund_recorded', ?, ?, ?, ?, ?)`,
        [orderId, order.payment_status, nextPayStatus, note, refundAmount, admin.username]
      );
      userNotifTitle = `💸 ការបង្វិលប្រាក់ (${orderRef})`;
      userNotifMessage = `ទឹកប្រាក់ $${refundAmount.toFixed(2)} សម្រាប់ ${order.product_name} ត្រូវបានបង្វិលជូនវិញ (${note})។`;
    } else if (action === 'confirm_delivery') {
      await conn.execute(
        `UPDATE sales_orders
         SET admin_delivery_confirmed_at = NOW(), admin_delivery_confirmed_by = ?, status = 'Completed'
         WHERE id = ?`,
        [admin.username, orderId]
      );
      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, old_value, new_value, note, actor)
         VALUES (?, 'delivery_confirmed', ?, 'Completed', ?, ?)`,
        [orderId, order.status, customNote || 'Admin confirmed delivery', admin.username]
      );
      userNotifTitle = `🎉 ការបញ្ជាទិញបានជោគជ័យ (${orderRef})`;
      userNotifMessage = `ទំនិញ ${order.product_name} × ${order.quantity} ត្រូវបានបញ្ជាក់ថាបានដឹកជញ្ជូនដល់ទីតាំង៖ ${order.location}។${customNote ? ` ព័ត៌មានបន្ថែម៖ ${customNote}` : ' អរគុណសម្រាប់ការគាំទ្រ!'}`;
    } else {
      // change_order_status
      const nextStatus = String(body.status ?? '').trim();
      if (!['Pending', 'Paid', 'Processing', 'Shipped', 'Completed', 'Cancelled'].includes(nextStatus)) {
        await conn.rollback();
        return NextResponse.json(
          { ok: false, error: 'Invalid status' },
          { status: 400 }
        );
      }

      if (
        nextStatus === 'Cancelled' &&
        order.status !== 'Cancelled' &&
        order.inventory_reserved &&
        order.product_id
      ) {
        await conn.execute(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [order.quantity, order.product_id]
        );
        await conn.execute(
          `INSERT INTO inventory_adjustments
           (product_id, product_name, change_amount, stock_before, stock_after, reason, actor)
           SELECT id, name, ?, stock - ?, stock, ?, ?
           FROM products WHERE id = ?`,
          [
            order.quantity,
            order.quantity,
            `Order ${orderRef} cancelled`,
            admin.username,
            order.product_id,
          ]
        ).catch(() => {});
      }

      await conn.execute(
        'UPDATE sales_orders SET status = ? WHERE id = ?',
        [nextStatus, orderId]
      );
      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, old_value, new_value, note, actor)
         VALUES (?, 'status_changed', ?, ?, ?, ?)`,
        [orderId, order.status, nextStatus, customNote || null, admin.username]
      );

      if (nextStatus === 'Processing') {
        userNotifTitle = `⏳ កំពុងរៀបចំទំនិញ (${orderRef})`;
        userNotifMessage = `ទំនិញ ${order.product_name} × ${order.quantity} កំពុងត្រូវបានវេចខ្ចប់ និងរៀបចំដឹកជញ្ជូនទៅកាន់៖ ${order.location}។${customNote ? ` (${customNote})` : ' រំពឹងទុកដឹកជញ្ជូនក្នុងពេលឆាប់ៗនេះ។'}`;
      } else if (nextStatus === 'Shipped') {
        userNotifTitle = `🚚 កំពុងដឹកជញ្ជូន (${orderRef})`;
        userNotifMessage = `ទំនិញ ${order.product_name} × ${order.quantity} បានចេញដំណើរហើយ! ទីតាំងទទួល៖ ${order.location}។${customNote ? ` ព័ត៌មានដឹកជញ្ជូន៖ ${customNote}` : ' សូមរង់ចាំទទួលទូរស័ព្ទពីអ្នកដឹកជញ្ជូន។'}`;
      } else if (nextStatus === 'Completed') {
        userNotifTitle = `🎉 ការបញ្ជាទិញបានបញ្ចប់ (${orderRef})`;
        userNotifMessage = `ទំនិញ ${order.product_name} × ${order.quantity} ត្រូវបានបញ្ចប់ដោយជោគជ័យ (ទីតាំង៖ ${order.location})។${customNote ? ` ព័ត៌មានបន្ថែម៖ ${customNote}` : ' អរគុណសម្រាប់ការទិញទំនិញ!'}`;
      } else if (nextStatus === 'Cancelled') {
        userNotifTitle = `❌ ការបញ្ជាទិញត្រូវបានបោះបង់ (${orderRef})`;
        userNotifMessage = `ការបញ្ជាទិញ ${order.product_name} × ${order.quantity} ត្រូវបានបោះបង់/បរាជ័យ។${customNote ? ` មូលហេតុ៖ ${customNote}` : ' សូមទាក់ទងជំនួយការសម្រាប់ព័ត៌មានបន្ថែម។'}`;
      } else if (nextStatus === 'Paid') {
        userNotifTitle = `✅ បានទូទាត់ប្រាក់ (${orderRef})`;
        userNotifMessage = `ការបញ្ជាទិញ ${order.product_name} × ${order.quantity} ត្រូវបានទទួលស្គាល់ការទូទាត់។ ទីតាំងដឹកជញ្ជូន៖ ${order.location}។`;
      } else {
        userNotifTitle = `📦 ស្ថានភាពការបញ្ជាទិញ (${orderRef})`;
        userNotifMessage = `ស្ថានភាពសម្រាប់ ${order.product_name} × ${order.quantity} ត្រូវបានប្តូរទៅជា ${nextStatus}។`;
      }
    }

    if (userNotifTitle && userNotifMessage) {
      await conn.execute(
        `INSERT INTO store_announcements (title, message, target_account_id, is_active)
         VALUES (?, ?, ?, 1)`,
        [userNotifTitle, userNotifMessage, order.account_id || null]
      ).catch(() => {});
    }

    await conn.commit();

    // Auto-send to Telegram bot when order is marked Completed or delivery confirmed
    const isCompleted =
      action === 'confirm_delivery' ||
      (action === 'change_order_status' && body.status === 'Completed');

    if (isCompleted) {
      const orderRef = String(order.order_reference || `#${orderId}`);
      const total = Math.max(
        0,
        Number(order.unit_price) * Number(order.quantity) -
          Number(order.discount_amount || 0)
      );
      let receiptBuffer: Buffer | undefined;
      if (order.receipt_data) {
        receiptBuffer = Buffer.from(String(order.receipt_data), 'base64');
      } else if (order.receipt_filename) {
        const stored = String(order.receipt_filename);
        try {
          if (/^https?:\/\//i.test(stored)) {
            const r = await fetch(stored);
            if (r.ok) receiptBuffer = Buffer.from(await r.arrayBuffer());
          } else {
            const safeName = path.basename(stored);
            receiptBuffer = await fs.readFile(
              path.join(/*turbopackIgnore: true*/ getPrivateReceiptDir(), safeName)
            );
          }
        } catch {
          // optional
        }
      }
      void sendOrderToTelegram({
        orderReference: `${orderRef} (✅ COMPLETED)`,
        customerName: String(order.customer_name),
        phoneNumber: String(order.phone_number),
        location: String(order.location),
        paymentMethod: String(order.payment_method || 'online'),
        itemsSummary: `• ${order.product_name} x${order.quantity} ($${total.toFixed(2)})`,
        total,
        receiptBuffer,
        receiptFilename: order.receipt_filename
          ? String(order.receipt_filename)
          : undefined,
        receiptMime: order.receipt_mime ? String(order.receipt_mime) : undefined,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    await conn.rollback();
    console.error('PATCH /api/admin/orders/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update order' },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
