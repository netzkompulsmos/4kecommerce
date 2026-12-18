'use client';

import React, { useEffect, useState } from 'react';
import { PackageSearch, Search, CheckCircle2, Clock, Package } from 'lucide-react';
import { useCart } from '@/context/CartContext';

interface OrderRow {
  id: number;
  product_name: string;
  customer_name: string;
  phone_number: string;
  location: string;
  quantity: number;
  unit_price: string | number;
  order_reference: string | null;
  payment_method: string | null;
  status: string;
  payment_status: string;
  discount_amount: string | number;
  created_at: string;
}

export default function OrdersPage() {
  const { clearCart } = useCart();
  const [phone, setPhone] = useState('');
  const [ref, setRef] = useState('');
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [myOrders, setMyOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stripeRef, setStripeRef] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('stripe_session_id');
    if (sessionId) {
      fetch('/api/stripe/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.order_reference) {
            setStripeRef(d.order_reference);
            clearCart();
            setRef(d.order_reference);
          }
        })
        .catch(() => {});
    }

    fetch('/api/customer-orders')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.orders)) {
          setMyOrders(d.orders);
        }
      })
      .catch(() => {});
  }, [clearCart]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams();
      if (phone.trim()) params.set('phone', phone.trim());
      if (ref.trim()) params.set('ref', ref.trim());
      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'Failed to find orders');
        setOrders([]);
        return;
      }
      setOrders(data.orders || []);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  const displayedOrders = searched ? orders : myOrders;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {stripeRef && (
        <div className="flex items-center gap-3 rounded-3xl border border-[#34c759]/30 bg-[#34c759]/10 p-4">
          <CheckCircle2 className="h-6 w-6 text-[#34c759]" />
          <div className="text-sm">
            <p className="font-bold">ការទូទាត់តាម Stripe បានជោគជ័យ!</p>
            <p className="opacity-80">
              Order Reference:{' '}
              <span className="font-mono font-bold">{stripeRef}</span>
            </p>
          </div>
        </div>
      )}

      <div className="liquid-glass flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-[#0071e3]/10 p-3 text-[#0071e3]">
            <PackageSearch className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              ប្រវត្តិ និងតាមដានការបញ្ជាទិញ
            </h1>
            <p className="text-xs opacity-70 sm:text-sm">
              មើលប្រវត្តិការបញ្ជាទិញរបស់អ្នក ឬស្វែងរកតាមលេខទូរស័ព្ទ / Order Ref។
            </p>
          </div>
        </div>
        {searched && (
          <button
            onClick={() => {
              setSearched(false);
              setPhone('');
              setRef('');
            }}
            className="self-start rounded-full border border-black/15 px-4 py-1.5 text-xs font-semibold hover:bg-black/5 sm:self-auto"
          >
            បង្ហាញប្រវត្តិរបស់ខ្ញុំ
          </button>
        )}
      </div>

      <form
        onSubmit={handleSearch}
        className="surface-card grid gap-3 rounded-3xl p-5 sm:grid-cols-3"
      >
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="លេខទូរស័ព្ទ (Phone number)"
          className="w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
        />
        <input
          type="text"
          value={ref}
          onChange={(e) => setRef(e.target.value)}
          placeholder="លេខកូដ (ORD-...)"
          className="w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-full bg-[#0071e3] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          <Search className="h-4 w-4" />
          {loading ? 'កំពុងស្វែងរក...' : 'ស្វែងរក'}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {displayedOrders.length === 0 && !loading && !error ? (
        <div className="surface-card rounded-3xl p-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p className="text-sm font-medium opacity-65">
            {searched
              ? 'រកមិនឃើញការបញ្ជាទិញតាមលេខនេះទេ។'
              : 'មិនទាន់មានប្រវត្តិការបញ្ជាទិញទេ (សូម Sign In ឬស្វែងរកតាមលេខទូរស័ព្ទ)។'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {displayedOrders.map((order) => (
            <div
              key={order.id}
              className="surface-card flex flex-col justify-between rounded-3xl p-5 transition hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#0071e3]">
                    {order.order_reference || `#${order.id}`}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      order.status === 'Completed'
                        ? 'bg-[#34c759]/15 text-[#34c759]'
                        : order.status === 'Cancelled'
                          ? 'bg-[#ff3b30]/15 text-[#ff3b30]'
                          : 'bg-[#0071e3]/10 text-[#0071e3]'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold">
                  {order.product_name} × {order.quantity}
                </h3>
                <p className="mt-1 text-xs opacity-70">
                  📍 {order.location}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-3 text-xs">
                <span className="flex items-center gap-1 opacity-65">
                  <Clock className="h-3.5 w-3.5" />
                  {new Date(order.created_at).toLocaleDateString()}
                </span>
                <span className="text-sm font-extrabold text-[#0071e3]">
                  $
                  {(
                    Number(order.unit_price) * order.quantity -
                    Number(order.discount_amount || 0)
                  ).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
