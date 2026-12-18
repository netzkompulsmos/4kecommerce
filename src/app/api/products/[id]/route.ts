import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid product id' },
        { status: 400 }
      );
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT id, name, description, price, cost_price, image, stock, low_stock_threshold, created_at
       FROM products WHERE id = ?`,
      [productId]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    const p = rows[0];
    return NextResponse.json({
      ok: true,
      product: {
        ...p,
        price: Number(p.price ?? 0),
        cost_price: p.cost_price !== null ? Number(p.cost_price) : null,
        stock: Number(p.stock),
        low_stock_threshold: Number(p.low_stock_threshold),
      },
    });
  } catch (error) {
    console.error('GET /api/products/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to fetch product' },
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

  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid product id' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const fields: string[] = [];
    const values: unknown[] = [];

    if (body.name !== undefined) {
      fields.push('name = ?');
      values.push(String(body.name).trim());
    }
    if (body.description !== undefined) {
      fields.push('description = ?');
      values.push(String(body.description).trim() || null);
    }
    if (body.price !== undefined) {
      fields.push('price = ?');
      values.push(Number(body.price));
    }
    if (body.cost_price !== undefined) {
      fields.push('cost_price = ?');
      values.push(body.cost_price === '' || body.cost_price === null ? null : Number(body.cost_price));
    }
    if (body.image !== undefined) {
      fields.push('image = ?');
      values.push(String(body.image).trim() || null);
    }
    if (body.stock !== undefined) {
      fields.push('stock = ?');
      values.push(Math.max(0, Math.floor(Number(body.stock))));
    }
    if (body.low_stock_threshold !== undefined) {
      fields.push('low_stock_threshold = ?');
      values.push(Math.max(0, Math.floor(Number(body.low_stock_threshold))));
    }

    if (fields.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(productId);
    const result = await query<ResultSetHeader>(
      `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { ok: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    if (body.price !== undefined || body.name !== undefined || body.stock !== undefined) {
      const prodRows = await query<RowDataPacket[]>(
        'SELECT name, price, stock FROM products WHERE id = ? LIMIT 1',
        [productId]
      ).catch(() => []);
      if (prodRows.length > 0) {
        await query<ResultSetHeader>(
          `INSERT INTO product_activity (product_id, product_name, action, actor, new_values)
           VALUES (?, ?, 'edit', ?, ?)`,
          [
            productId,
            prodRows[0].name,
            admin.username,
            JSON.stringify({ price: prodRows[0].price, stock: prodRows[0].stock }),
          ]
        ).catch(() => {});

        if (body.price !== undefined || body.name !== undefined) {
          await query<ResultSetHeader>(
            'INSERT INTO store_announcements (title, message, target_account_id, is_active) VALUES (?, ?, NULL, 1)',
            [
              `🔄 បច្ចុប្បន្នភាពទំនិញ: ${prodRows[0].name}`,
              `ទំនិញ "${prodRows[0].name}" ត្រូវបានធ្វើបច្ចុប្បន្នភាព (តម្លៃ៖ $${Number(prodRows[0].price).toFixed(2)})។`,
            ]
          ).catch(() => {});
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('PATCH /api/products/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { ok: false, error: 'Invalid product id' },
        { status: 400 }
      );
    }

    const result = await query<ResultSetHeader>(
      'DELETE FROM products WHERE id = ?',
      [productId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { ok: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/products/[id] error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}
