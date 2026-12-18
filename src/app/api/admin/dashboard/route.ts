import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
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
    const [todayStats] = await query<RowDataPacket[]>(
      `SELECT
         COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN quantity ELSE 0 END), 0) AS units_today,
         COALESCE(SUM(CASE WHEN payment_status IN ('verified','partially_refunded','refunded') AND status <> 'Cancelled'
           THEN GREATEST(0, (unit_price * quantity) - COALESCE(discount_amount, 0))
           ELSE 0 END), 0) AS revenue_today,
         COALESCE(SUM(CASE WHEN payment_status IN ('verified','partially_refunded','refunded') AND status <> 'Cancelled' AND unit_cost IS NOT NULL
           THEN ((unit_price - unit_cost) * quantity) - COALESCE(discount_amount, 0)
           ELSE 0 END), 0) AS profit_today
       FROM sales_orders
       WHERE DATE(created_at) = CURDATE()`
    );

    const [yesterdayStats] = await query<RowDataPacket[]>(
      `SELECT
         COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN quantity ELSE 0 END), 0) AS units_yesterday
       FROM sales_orders
       WHERE DATE(created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)`
    );

    const [stockStats] = await query<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS total_products,
         COALESCE(SUM(stock), 0) AS total_units,
         SUM(CASE WHEN stock <= low_stock_threshold THEN 1 ELSE 0 END) AS low_stock_count
       FROM products`
    );

    const productActivity = await query<RowDataPacket[]>(
      `SELECT id, product_id, product_name, action, actor, created_at
       FROM product_activity
       ORDER BY created_at DESC
       LIMIT 30`
    ).catch(() => []);

    return NextResponse.json({
      ok: true,
      kpis: {
        unitsToday: Number(todayStats?.units_today ?? 0),
        unitsYesterday: Number(yesterdayStats?.units_yesterday ?? 0),
        revenueToday: Number(todayStats?.revenue_today ?? 0),
        profitToday: Number(todayStats?.profit_today ?? 0),
        totalProducts: Number(stockStats?.total_products ?? 0),
        totalStockUnits: Number(stockStats?.total_units ?? 0),
        lowStockCount: Number(stockStats?.low_stock_count ?? 0),
      },
      productActivity,
    });
  } catch (error) {
    console.error('GET /api/admin/dashboard error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load dashboard' },
      { status: 500 }
    );
  }
}
