import { NextRequest, NextResponse } from 'next/server';
import { pool, query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { RowDataPacket } from 'mysql2';

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const products = await query<RowDataPacket[]>(
      'SELECT id, name, price, stock, low_stock_threshold FROM products ORDER BY stock ASC, id DESC'
    );
    const adjustments = await query<RowDataPacket[]>(
      `SELECT id, product_id, product_name,
              stock_before AS previous_stock,
              change_amount AS stock_change,
              stock_after AS new_stock,
              reason, actor, created_at
       FROM inventory_adjustments
       ORDER BY created_at DESC
       LIMIT 100`
    ).catch(() => []);

    return NextResponse.json({ ok: true, products, adjustments });
  } catch (error) {
    console.error('GET /api/admin/inventory error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load inventory' },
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

  const conn = await pool.getConnection();
  try {
    const body = await request.json();
    const action = String(body.action ?? 'adjust_stock');
    const productId = Number(body.product_id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid product_id' },
        { status: 400 }
      );
    }

    await conn.beginTransaction();
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT id, name, stock, low_stock_threshold FROM products WHERE id = ? FOR UPDATE',
      [productId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return NextResponse.json(
        { ok: false, error: 'Product not found' },
        { status: 404 }
      );
    }
    const product = rows[0];

    if (action === 'set_threshold') {
      const threshold = Math.max(0, Math.floor(Number(body.threshold ?? 5)));
      await conn.execute(
        'UPDATE products SET low_stock_threshold = ? WHERE id = ?',
        [threshold, productId]
      );
    } else {
      const delta = Math.trunc(Number(body.delta ?? 0));
      const reason = String(body.reason ?? 'Manual stock adjustment').trim();
      const prevStock = Number(product.stock);
      const newStock = Math.max(0, prevStock + delta);

      await conn.execute('UPDATE products SET stock = ? WHERE id = ?', [
        newStock,
        productId,
      ]);

      await conn.execute(
        `INSERT INTO inventory_adjustments
         (product_id, product_name, change_amount, stock_before, stock_after, reason, actor)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [productId, product.name, newStock - prevStock, prevStock, newStock, reason, admin.username]
      );
    }

    await conn.commit();
    return NextResponse.json({ ok: true });
  } catch (error) {
    await conn.rollback();
    console.error('POST /api/admin/inventory error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update inventory' },
      { status: 500 }
    );
  } finally {
    conn.release();
  }
}
