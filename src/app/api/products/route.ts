import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q')?.trim() || '';
    const inStockOnly = searchParams.get('inStock') === '1';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (inStockOnly) {
      conditions.push('stock > 0');
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await query<RowDataPacket[]>(
      `SELECT id, name, description, price, cost_price, image, stock, low_stock_threshold, created_at
       FROM products
       ${whereClause}
       ORDER BY id DESC`,
      params
    );

    const products = rows.map((row) => ({
      ...row,
      price: row.price !== null ? Number(row.price) : 0,
      cost_price: row.cost_price !== null ? Number(row.cost_price) : null,
      stock: Number(row.stock),
      low_stock_threshold: Number(row.low_stock_threshold),
    }));

    return NextResponse.json({ ok: true, products });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load products' },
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
    const name = String(body.name ?? '').trim();
    const description = String(body.description ?? '').trim();
    const price = Number(body.price ?? 0);
    const costPrice =
      body.cost_price !== undefined && body.cost_price !== ''
        ? Number(body.cost_price)
        : null;
    const image = String(body.image ?? '').trim();
    const stock = Math.max(0, Math.floor(Number(body.stock ?? 0)));
    const lowStockThreshold = Math.max(
      0,
      Math.floor(Number(body.low_stock_threshold ?? 5))
    );

    if (!name || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { ok: false, error: 'Valid product name and price are required' },
        { status: 400 }
      );
    }

    const result = await query<ResultSetHeader>(
      `INSERT INTO products (name, description, price, cost_price, image, stock, low_stock_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, description || null, price, costPrice, image || null, stock, lowStockThreshold]
    );

    await query<ResultSetHeader>(
      `INSERT INTO product_activity (product_id, product_name, action, actor, new_values)
       VALUES (?, ?, 'add', ?, ?)`,
      [result.insertId, name, admin.username, JSON.stringify({ price, stock })]
    ).catch(() => {});

    await query<ResultSetHeader>(
      'INSERT INTO store_announcements (title, message, target_account_id, is_active) VALUES (?, ?, NULL, 1)',
      [
        `🆕 ទំនិញថ្មី: ${name}`,
        `ទំនិញថ្មី "${name}" តម្លៃ $${price.toFixed(2)} មានដាក់លក់ក្នុងហាងហើយ!`,
      ]
    ).catch(() => {});

    return NextResponse.json(
      { ok: true, id: result.insertId },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/products error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to create product' },
      { status: 500 }
    );
  }
}
