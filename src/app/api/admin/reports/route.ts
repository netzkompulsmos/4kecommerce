import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import type { RowDataPacket } from 'mysql2';

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const from =
      searchParams.get('from') ||
      new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10);
    const to = searchParams.get('to') || new Date().toISOString().slice(0, 10);
    const exportCsv = searchParams.get('export') === 'csv';

    const dailyRows = await query<RowDataPacket[]>(
      `SELECT DATE(created_at) AS day,
              COUNT(*) AS orders_count,
              COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN quantity ELSE 0 END), 0) AS units_sold,
              COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN (unit_price * quantity) - COALESCE(discount_amount, 0) ELSE 0 END), 0) AS revenue,
              COALESCE(SUM(CASE WHEN status <> 'Cancelled' AND unit_cost IS NOT NULL THEN ((unit_price - unit_cost) * quantity) - COALESCE(discount_amount, 0) ELSE 0 END), 0) AS profit
       FROM sales_orders
       WHERE DATE(created_at) BETWEEN ? AND ?
       GROUP BY DATE(created_at)
       ORDER BY day DESC`,
      [from, to]
    );

    const topProducts = await query<RowDataPacket[]>(
      `SELECT product_name,
              SUM(quantity) AS total_units,
              SUM((unit_price * quantity) - COALESCE(discount_amount, 0)) AS total_revenue
       FROM sales_orders
       WHERE DATE(created_at) BETWEEN ? AND ? AND status <> 'Cancelled'
       GROUP BY product_name
       ORDER BY total_units DESC
       LIMIT 20`,
      [from, to]
    );

    if (exportCsv) {
      const lines = ['Date,Orders,Units Sold,Revenue,Profit'];
      for (const r of dailyRows) {
        lines.push(
          `${String(r.day).slice(0, 10)},${r.orders_count},${r.units_sold},${Number(r.revenue).toFixed(2)},${Number(r.profit).toFixed(2)}`
        );
      }
      return new NextResponse('\uFEFF' + lines.join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="sales-report-${from}-to-${to}.csv"`,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      from,
      to,
      daily: dailyRows,
      topProducts,
    });
  } catch (error) {
    console.error('GET /api/admin/reports error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to generate report' },
      { status: 500 }
    );
  }
}
