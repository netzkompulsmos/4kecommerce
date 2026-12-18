import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { pool, query } from '@/lib/db';
import { getAdminSession, getCustomerSession } from '@/lib/auth';
import { uploadAsset } from '@/lib/storage';
import { sendOrderToTelegram } from '@/lib/telegram';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export const dynamic = 'force-dynamic';

function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9+]/g, '');
}

function generateOrderReference(prefix = 'ORD'): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

const ALLOWED_RECEIPT_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'application/pdf': 'pdf',
};

async function sendTelegramOrder(
  caption: string,
  receiptBuffer?: Buffer,
  receiptFilename?: string,
  receiptMime?: string
): Promise<boolean> {
  const relayUrl = process.env.TELEGRAM_RELAY_URL?.replace(/\/+$/, '');
  const relaySecret = process.env.TELEGRAM_RELAY_SECRET;

  if (relayUrl && relaySecret) {
    try {
      const form = new FormData();
      form.append('caption', caption);
      if (receiptBuffer && receiptFilename) {
        const blob = new Blob([new Uint8Array(receiptBuffer)], {
          type: receiptMime || 'application/octet-stream',
        });
        form.append('receipt', blob, receiptFilename);
      }
      const res = await fetch(`${relayUrl}/send-order`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${relaySecret}` },
        body: form,
      });
      if (res.ok) return true;
    } catch (err) {
      console.error('Telegram relay error:', err);
    }
  }

  const token =
    process.env.Telegram_bot_token || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.Telegram_chat_id || process.env.chat_id;
  if (!token || !chatId) return false;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: caption,
        parse_mode: 'HTML',
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('Telegram bot error:', err);
    return false;
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone')?.trim() || '';
    const ref = searchParams.get('ref')?.trim() || '';
    const admin = await getAdminSession();

    if (admin && !phone && !ref) {
      const rows = await query<RowDataPacket[]>(
        `SELECT id, account_id, product_id, product_name, customer_name, phone_number, location,
                quantity, unit_price, order_reference, payment_method, status, payment_status,
                receipt_filename, receipt_mime, discount_amount, created_at,
                CASE WHEN receipt_data IS NOT NULL THEN 1 ELSE 0 END AS has_receipt_data
         FROM sales_orders
         ORDER BY id DESC
         LIMIT 200`
      );
      return NextResponse.json({ ok: true, orders: rows });
    }

    if (!phone && !ref) {
      return NextResponse.json(
        { ok: false, error: 'Phone number or order reference is required' },
        { status: 400 }
      );
    }

    const conditions: string[] = [];
    const params: unknown[] = [];
    if (phone) {
      conditions.push('(phone_normalized = ? OR phone_number = ?)');
      params.push(normalizePhone(phone), phone);
    }
    if (ref) {
      conditions.push('order_reference = ?');
      params.push(ref);
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, product_id, product_name, customer_name, phone_number, location,
              quantity, unit_price, order_reference, payment_method, status,
              payment_status, coupon_code, discount_amount, customer_delivery_status,
              created_at
       FROM sales_orders
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    );

    return NextResponse.json({ ok: true, orders: rows });
  } catch (error) {
    console.error('GET /api/orders error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load orders' },
      { status: 500 }
    );
  }
}

interface OrderItemInput {
  productId: number;
  quantity: number;
}

export async function POST(request: NextRequest) {
  const conn = await pool.getConnection();
  try {
    const customer = await getCustomerSession();
    const accountId = customer ? customer.accountId || customer.id : null;

    const contentType = request.headers.get('content-type') || '';
    let customerName = '';
    let phoneNumber = '';
    let location = '';
    let paymentMethod = 'online';
    let couponCode: string | null = null;
    let items: OrderItemInput[] = [];
    let receiptFile: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      customerName = String(formData.get('customer_name') ?? '').trim();
      phoneNumber = String(formData.get('phone_number') ?? '').trim();
      location = String(formData.get('location') ?? '').trim();
      paymentMethod = String(formData.get('payment_method') ?? 'online').trim();
      const rawCoupon = String(formData.get('coupon_code') ?? '').trim();
      couponCode = rawCoupon ? rawCoupon.toUpperCase() : null;
      const rawItems = String(formData.get('items') ?? '[]');
      items = JSON.parse(rawItems);
      receiptFile = formData.get('receipt') as File | null;
    } else {
      const body = await request.json();
      customerName = String(body.customer_name ?? '').trim();
      phoneNumber = String(body.phone_number ?? '').trim();
      location = String(body.location ?? '').trim();
      paymentMethod = String(body.payment_method ?? 'online').trim();
      couponCode = body.coupon_code
        ? String(body.coupon_code).trim().toUpperCase()
        : null;
      items = Array.isArray(body.items) ? body.items : [];
    }

    if (!customerName || !phoneNumber || !location || items.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Customer name, phone, location, and at least one item are required',
        },
        { status: 400 }
      );
    }

    let receiptFilename: string | null = null;
    let receiptMime: string | null = null;
    let receiptData: string | null = null;
    let receiptBuffer: Buffer | undefined;

    if (receiptFile && receiptFile.size > 0) {
      if (receiptFile.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { ok: false, error: 'Receipt file must be 5 MB or smaller' },
          { status: 400 }
        );
      }
      const ext = ALLOWED_RECEIPT_EXT[receiptFile.type];
      if (!ext) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Receipt must be JPG, PNG, WebP, GIF, HEIC, or PDF',
          },
          { status: 400 }
        );
      }
      receiptBuffer = Buffer.from(await receiptFile.arrayBuffer());
      const rawFilename = `receipt_${Date.now()}_${crypto.randomBytes(5).toString('hex')}.${ext}`;
      receiptMime = receiptFile.type;
      const uploaded = await uploadAsset({
        buffer: receiptBuffer,
        filename: rawFilename,
        mimeType: receiptMime,
        folder: 'receipts',
      });
      receiptFilename = uploaded.storedAs;
      if (!/^https?:\/\//i.test(receiptFilename)) {
        receiptData = receiptBuffer.toString('base64');
      }
    }

    const phoneNormalized = normalizePhone(phoneNumber);
    const orderReference = generateOrderReference('ORD');

    await conn.beginTransaction();

    // Check customer blocklist
    const [blockedRows] = await conn.execute<RowDataPacket[]>(
      'SELECT is_blocked FROM customer_profiles WHERE phone_normalized = ? LIMIT 1',
      [phoneNormalized]
    );
    if (blockedRows.length > 0 && blockedRows[0].is_blocked) {
      await conn.rollback();
      return NextResponse.json(
        { ok: false, error: 'This phone number is restricted from ordering.' },
        { status: 403 }
      );
    }

    // Upsert customer profile
    await conn.execute(
      `INSERT INTO customer_profiles (phone_normalized, phone_number, customer_name)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE phone_number = VALUES(phone_number), customer_name = VALUES(customer_name)`,
      [phoneNormalized, phoneNumber, customerName]
    );

    let subtotal = 0;
    const resolvedItems: Array<{
      id: number;
      name: string;
      price: number;
      cost_price: number | null;
      quantity: number;
      newStock: number;
      lowThreshold: number;
    }> = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const qty = Math.max(1, Math.floor(Number(item.quantity)));
      const [prodRows] = await conn.execute<RowDataPacket[]>(
        'SELECT id, name, price, cost_price, stock, low_stock_threshold FROM products WHERE id = ? FOR UPDATE',
        [productId]
      );
      if (prodRows.length === 0) {
        await conn.rollback();
        return NextResponse.json(
          { ok: false, error: `Product #${productId} not found` },
          { status: 404 }
        );
      }
      const product = prodRows[0];
      if (Number(product.stock) < qty) {
        await conn.rollback();
        return NextResponse.json(
          {
            ok: false,
            error: `Insufficient stock for "${product.name}" (available: ${product.stock})`,
          },
          { status: 400 }
        );
      }

      const prevStock = Number(product.stock);
      const newStock = prevStock - qty;
      const unitPrice = Number(product.price ?? 0);
      subtotal += unitPrice * qty;

      resolvedItems.push({
        id: Number(product.id),
        name: String(product.name),
        price: unitPrice,
        cost_price:
          product.cost_price !== null ? Number(product.cost_price) : null,
        quantity: qty,
        newStock,
        lowThreshold: Number(product.low_stock_threshold ?? 5),
      });

      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [
        newStock,
        productId,
      ]);

      await conn.execute(
        `INSERT INTO inventory_adjustments
         (product_id, product_name, change_amount, stock_before, stock_after, reason, actor)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [productId, product.name, -qty, prevStock, newStock, `Order ${orderReference}`, customerName]
      ).catch(() => {});

      if (newStock <= Number(product.low_stock_threshold ?? 5)) {
        await conn.execute(
          `INSERT INTO admin_notifications (notification_type, title, message, target_url)
           VALUES ('low_stock', ?, ?, '/admin?tab=inventory')`,
          [
            `Low Stock: ${product.name}`,
            `Only ${newStock} unit(s) left after order ${orderReference}.`,
          ]
        ).catch(() => {});
      }
    }

    let couponId: number | null = null;
    let totalDiscount = 0;

    if (couponCode) {
      const [couponRows] = await conn.execute<RowDataPacket[]>(
        `SELECT id, discount_type, discount_value, minimum_subtotal, max_uses, uses_count, is_active, expires_at
         FROM discount_coupons WHERE coupon_code = ? FOR UPDATE`,
        [couponCode]
      );
      if (couponRows.length > 0) {
        const c = couponRows[0];
        const valid =
          c.is_active &&
          (!c.expires_at || new Date(c.expires_at) >= new Date()) &&
          (c.max_uses === null || Number(c.uses_count) < Number(c.max_uses)) &&
          subtotal >= Number(c.minimum_subtotal ?? 0);
        if (valid) {
          couponId = Number(c.id);
          const val = Number(c.discount_value);
          totalDiscount =
            c.discount_type === 'percent'
              ? Math.min(subtotal, (subtotal * val) / 100)
              : Math.min(subtotal, val);
          await conn.execute(
            'UPDATE discount_coupons SET uses_count = uses_count + 1 WHERE id = ?',
            [couponId]
          );
        }
      }
    }

    const insertedIds: number[] = [];
    for (let i = 0; i < resolvedItems.length; i++) {
      const item = resolvedItems[i];
      const itemDiscount = i === 0 ? Number(totalDiscount.toFixed(2)) : 0;

      const [orderResult] = await conn.execute<ResultSetHeader>(
        `INSERT INTO sales_orders
         (product_id, account_id, product_name, customer_name, phone_number, phone_normalized, location,
          quantity, unit_price, unit_cost, order_reference, payment_method, status, payment_status,
          receipt_filename, receipt_mime, receipt_data, inventory_reserved, coupon_id, coupon_code, discount_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'pending', ?, ?, ?, 1, ?, ?, ?)`,
        [
          item.id,
          accountId,
          item.name,
          customerName,
          phoneNumber,
          phoneNormalized,
          location,
          item.quantity,
          item.price,
          item.cost_price,
          orderReference,
          paymentMethod,
          receiptFilename,
          receiptMime,
          receiptData,
          couponId,
          couponId ? couponCode : null,
          itemDiscount,
        ]
      );

      insertedIds.push(orderResult.insertId);

      await conn.execute(
        `INSERT INTO sales_order_history (order_id, event_type, new_value, note, actor)
         VALUES (?, 'created', 'Pending', ?, ?)`,
        [
          orderResult.insertId,
          `Order placed via ${paymentMethod}`,
          customerName,
        ]
      );
    }

    await conn.execute(
      `INSERT INTO admin_notifications (notification_type, title, message, target_url)
       VALUES ('new_order', ?, ?, '/admin?tab=orders')`,
      [
        `New Order ${orderReference}`,
        `${customerName} (${phoneNumber}) ordered ${resolvedItems.length} item(s).`,
      ]
    ).catch(() => {});

    await conn.commit();

    const finalTotal = Math.max(0, subtotal - totalDiscount);
    const itemsSummary = resolvedItems
      .map(
        (it) =>
          `• ${it.name} x${it.quantity} ($${(it.price * it.quantity).toFixed(2)})`
      )
      .join('\n');

    const tgResult = await sendOrderToTelegram({
      orderReference,
      customerName,
      phoneNumber,
      location,
      paymentMethod,
      itemsSummary,
      total: finalTotal,
      receiptBuffer,
      receiptFilename: receiptFilename ?? undefined,
      receiptMime: receiptMime ?? undefined,
    });

    return NextResponse.json(
      {
        ok: true,
        order_reference: orderReference,
        order_ids: insertedIds,
        subtotal: Number(subtotal.toFixed(2)),
        discount: Number(totalDiscount.toFixed(2)),
        total: Number(finalTotal.toFixed(2)),
        telegram_sent: tgResult.sent,
      },
      { status: 201 }
    );
  } catch (error) {
    await conn.rollback();
    console.error('POST /api/orders error:', error);
    const detail = error instanceof Error ? error.message : 'Failed to place order';
    return NextResponse.json(
      { ok: false, error: `Failed to place order: ${detail}` },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
