import { query } from '@/lib/db';
import { getStoreSettings } from '@/lib/settings';
import { ProductCatalog } from '@/components/ProductCatalog';
import type { Product } from '@/context/CartContext';
import type { RowDataPacket } from 'mysql2';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const settings = await getStoreSettings();
  let products: Product[] = [];
  let dbError: string | null = null;

  try {
    const rows = await query<RowDataPacket[]>(
      `SELECT id, name, description, price, image, stock, low_stock_threshold
       FROM products
       WHERE stock > 0
       ORDER BY id DESC`
    );
    products = rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      description: r.description ? String(r.description) : null,
      price: Number(r.price ?? 0),
      image: r.image ? String(r.image) : null,
      stock: Number(r.stock),
      low_stock_threshold: Number(r.low_stock_threshold),
    }));
  } catch (err) {
    console.error('HomePage DB load error:', err);
    dbError =
      'Unable to connect to MySQL database. Make sure XAMPP MySQL is running.';
  }

  if (dbError) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-800">
        <h2 className="text-lg font-bold">Database Connection Issue</h2>
        <p className="mt-2 text-sm">{dbError}</p>
      </div>
    );
  }

  return <ProductCatalog initialProducts={products} settings={settings} />;
}
