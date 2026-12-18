'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Trash2, Plus, Lock, Ban, CheckCircle2 } from 'lucide-react';

interface InventoryProduct {
  id: number;
  name: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
}
interface AdjustmentRow {
  id: number;
  product_name: string;
  previous_stock: number;
  stock_change: number;
  new_stock: number;
  reason: string;
  actor: string;
  created_at: string;
}

export function InventoryTab() {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [adjustments, setAdjustments] = useState<AdjustmentRow[]>([]);
  const [selectedId, setSelectedId] = useState<number>(0);
  const [delta, setDelta] = useState('0');
  const [reason, setReason] = useState('Restock');

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/inventory').then((r) => r.json());
    if (res.ok) {
      setProducts(res.products || []);
      setAdjustments(res.adjustments || []);
      if (!selectedId && res.products?.[0]) setSelectedId(res.products[0].id);
    }
  }, [selectedId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'adjust_stock',
        product_id: selectedId,
        delta: Number(delta),
        reason,
      }),
    });
    setDelta('0');
    void load();
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdjust}
        className="surface-card grid gap-3 rounded-3xl p-5 md:grid-cols-12"
      >
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="w-full min-w-0 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm md:col-span-5"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} (Stock: {p.stock})
            </option>
          ))}
        </select>
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          placeholder="+/- Qty"
          className="w-full min-w-0 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm md:col-span-2"
        />
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason"
          className="w-full min-w-0 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm md:col-span-3"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-[#0071e3] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 md:col-span-2"
        >
          Apply
        </button>
      </form>

      <div className="surface-card overflow-x-auto rounded-3xl">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-black/10 opacity-70">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Prev</th>
              <th className="px-4 py-3">Change</th>
              <th className="px-4 py-3">New</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {adjustments.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5 font-medium">{a.product_name}</td>
                <td className="px-4 py-2.5">{a.previous_stock}</td>
                <td
                  className={`px-4 py-2.5 font-bold ${
                    a.stock_change >= 0 ? 'text-[#34c759]' : 'text-[#ff3b30]'
                  }`}
                >
                  {a.stock_change >= 0 ? `+${a.stock_change}` : a.stock_change}
                </td>
                <td className="px-4 py-2.5 font-semibold">{a.new_stock}</td>
                <td className="px-4 py-2.5">{a.reason}</td>
                <td className="px-4 py-2.5 opacity-70">{a.actor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface AccountSummary {
  totalUsers: number;
  activeUsers: number;
  disabledUsers: number;
}
interface AccountRow {
  id: number;
  name: string;
  email: string;
  is_active: number;
  active_sessions: number;
  last_login_at: string | null;
  login_count: number;
}
interface CustomerRow {
  phone_normalized: string;
  phone_number: string;
  customer_name: string;
  notes: string | null;
  is_blocked: number;
  order_count: number;
  total_spent: string | number;
}
interface LoginHistoryRow {
  id: number;
  name: string;
  email: string;
  ip_address: string;
  login_method: string;
  created_at: string;
}

export function CustomersTab() {
  const [summary, setSummary] = useState<AccountSummary>({
    totalUsers: 0,
    activeUsers: 0,
    disabledUsers: 0,
  });
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [logins, setLogins] = useState<LoginHistoryRow[]>([]);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/customers').then((r) => r.json());
    if (res.ok) {
      if (res.summary) setSummary(res.summary);
      setAccounts(res.accounts || []);
      setCustomers(res.customers || []);
      setLogins(res.loginHistory || []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleAccountActive(accountId: number) {
    await fetch('/api/admin/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'toggle_account_active',
        account_id: accountId,
      }),
    });
    void load();
  }

  async function revokeUserSessions(accountId: number) {
    await fetch('/api/admin/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'revoke_user_sessions',
        account_id: accountId,
      }),
    });
    void load();
  }

  async function toggleBlock(c: CustomerRow) {
    await fetch('/api/admin/customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_customer',
        phone_normalized: c.phone_normalized,
        notes: c.notes || '',
        is_blocked: !c.is_blocked,
      }),
    });
    void load();
  }

  return (
    <div className="space-y-6">
      {/* User Accounts Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="surface-card rounded-3xl p-4">
          <p className="text-xs opacity-65">Total Registered Users</p>
          <p className="mt-1 text-2xl font-extrabold">{summary.totalUsers}</p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-xs opacity-65">Currently Active (Logged In)</p>
          <p className="mt-1 text-2xl font-extrabold text-[#34c759]">
            {summary.activeUsers}
          </p>
        </div>
        <div className="surface-card rounded-3xl p-4">
          <p className="text-xs opacity-65">Disabled Accounts</p>
          <p className="mt-1 text-2xl font-extrabold text-[#ff3b30]">
            {summary.disabledUsers}
          </p>
        </div>
      </div>

      {/* Registered User Accounts by Email */}
      <div className="surface-card overflow-x-auto rounded-3xl">
        <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
          User Accounts &amp; Active Sessions ({accounts.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-black/10 opacity-70">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Session</th>
              <th className="px-4 py-3">Logins</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {accounts.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5 font-semibold">{a.name}</td>
                <td className="px-4 py-2.5">{a.email}</td>
                <td className="px-4 py-2.5">
                  {!a.is_active ? (
                    <span className="rounded-full bg-[#ff3b30]/15 px-2 py-0.5 font-semibold text-[#ff3b30]">
                      Disabled
                    </span>
                  ) : a.active_sessions > 0 ? (
                    <span className="rounded-full bg-[#34c759]/15 px-2 py-0.5 font-semibold text-[#34c759]">
                      Active ({a.active_sessions})
                    </span>
                  ) : (
                    <span className="rounded-full bg-black/5 px-2 py-0.5 opacity-65">
                      Offline
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5">{a.login_count}</td>
                <td className="px-4 py-2.5 opacity-70">
                  {a.last_login_at
                    ? new Date(a.last_login_at).toLocaleString()
                    : '—'}
                </td>
                <td className="px-4 py-2.5 text-right space-x-1.5">
                  {a.active_sessions > 0 && (
                    <button
                      onClick={() => revokeUserSessions(a.id)}
                      className="rounded-lg border border-black/15 px-2 py-1 hover:bg-black/5"
                    >
                      Force Logout
                    </button>
                  )}
                  <button
                    onClick={() => toggleAccountActive(a.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      a.is_active
                        ? 'bg-[#ff3b30]/10 text-[#ff3b30]'
                        : 'bg-[#34c759]/10 text-[#34c759]'
                    }`}
                  >
                    {a.is_active ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="surface-card overflow-x-auto rounded-3xl">
        <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
          Customer Profiles ({customers.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-black/10 opacity-70">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Spent</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {customers.map((c) => (
              <tr key={c.phone_normalized}>
                <td className="px-4 py-2.5 font-medium">{c.customer_name}</td>
                <td className="px-4 py-2.5">{c.phone_number}</td>
                <td className="px-4 py-2.5">{c.order_count}</td>
                <td className="px-4 py-2.5">${Number(c.total_spent).toFixed(2)}</td>
                <td className="px-4 py-2.5">
                  {c.is_blocked ? (
                    <span className="rounded-full bg-[#ff3b30]/15 px-2 py-0.5 text-[#ff3b30] font-semibold">
                      Blocked
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#34c759]/15 px-2 py-0.5 text-[#34c759] font-semibold">
                      Active
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    onClick={() => toggleBlock(c)}
                    className="inline-flex items-center gap-1 rounded-lg border border-black/15 px-2.5 py-1 hover:bg-black/5"
                  >
                    {c.is_blocked ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-[#34c759]" /> Unblock
                      </>
                    ) : (
                      <>
                        <Ban className="h-3 w-3 text-[#ff3b30]" /> Block
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="surface-card overflow-x-auto rounded-3xl">
        <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
          Google Sign-In History ({logins.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-black/10 opacity-70">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Method</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {logins.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2.5 font-medium">{l.name}</td>
                <td className="px-4 py-2.5">{l.email}</td>
                <td className="px-4 py-2.5 font-mono">{l.ip_address}</td>
                <td className="px-4 py-2.5">{l.login_method}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface DailyReport {
  day: string;
  orders_count: number;
  units_sold: number;
  revenue: string | number;
  profit: string | number;
}
interface TopProduct {
  product_name: string;
  total_units: number;
  total_revenue: string | number;
}

export function ReportsTab() {
  const [from, setFrom] = useState(
    new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10)
  );
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [daily, setDaily] = useState<DailyReport[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/reports?from=${from}&to=${to}`).then(
      (r) => r.json()
    );
    if (res.ok) {
      setDaily(res.daily || []);
      setTopProducts(res.topProducts || []);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-xl border border-black/15 bg-transparent px-3 py-1.5"
          />
          <span>to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-xl border border-black/15 bg-transparent px-3 py-1.5"
          />
        </div>
        <a
          href={`/api/admin/reports?from=${from}&to=${to}&export=csv`}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card overflow-x-auto rounded-3xl">
          <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
            Daily Sales Breakdown
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/10 opacity-70">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {daily.map((d) => (
                <tr key={String(d.day)}>
                  <td className="px-4 py-2.5">{String(d.day).slice(0, 10)}</td>
                  <td className="px-4 py-2.5">{d.orders_count}</td>
                  <td className="px-4 py-2.5">{d.units_sold}</td>
                  <td className="px-4 py-2.5 font-semibold">
                    ${Number(d.revenue).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="surface-card overflow-x-auto rounded-3xl">
          <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
            Top Selling Products
          </div>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/10 opacity-70">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {topProducts.map((tp) => (
                <tr key={tp.product_name}>
                  <td className="px-4 py-2.5 font-medium">{tp.product_name}</td>
                  <td className="px-4 py-2.5">{tp.total_units}</td>
                  <td className="px-4 py-2.5 font-semibold">
                    ${Number(tp.total_revenue).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface CouponRow {
  id: number;
  coupon_code: string;
  discount_type: string;
  discount_value: string | number;
  uses_count: number;
  max_uses: number | null;
  is_active: number;
}

export function PromotionsAndSettingsTab() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'fixed'>('percent');
  const [val, setVal] = useState('10');

  const [storeName, setStoreName] = useState('4K STORE');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroDesc, setHeroDesc] = useState('');
  const [aboutTitle, setAboutTitle] = useState('');
  const [aboutDesc, setAboutDesc] = useState('');
  const [aboutMission, setAboutMission] = useState('');
  const [aboutVision, setAboutVision] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');

  const load = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([
      fetch('/api/admin/promotions').then((r) => r.json()),
      fetch('/api/admin/settings').then((r) => r.json()),
    ]);
    if (pRes.ok) setCoupons(pRes.coupons || []);
    if (sRes.ok && sRes.settings) {
      setStoreName(sRes.settings.store_name || '4K STORE');
      setHeroTitle(sRes.settings.home_hero_title || '');
      setHeroDesc(sRes.settings.home_hero_description || '');
      setAboutTitle(sRes.settings.about_title || '');
      setAboutDesc(sRes.settings.about_description || '');
      setAboutMission(sRes.settings.about_mission || '');
      setAboutVision(sRes.settings.about_vision || '');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSaveCoupon(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_coupon',
        coupon_code: code,
        discount_type: type,
        discount_value: Number(val),
      }),
    });
    setCode('');
    void load();
  }

  async function handleToggleCoupon(id: number) {
    await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_coupon', id }),
    });
    void load();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_settings',
        store_name: storeName,
        home_hero_title: heroTitle,
        home_hero_description: heroDesc,
        about_title: aboutTitle,
        about_description: aboutDesc,
        about_mission: aboutMission,
        about_vision: aboutVision,
      }),
    });
    alert('Store & About Us settings saved!');
  }

  async function handlePublishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'publish_announcement',
        title: annTitle,
        message: annMsg,
      }),
    });
    setAnnTitle('');
    setAnnMsg('');
    alert('Announcement published to storefront bell!');
  }

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-5 space-y-4">
        <h3 className="font-bold">Promotions &amp; Discount Coupons</h3>
        <form onSubmit={handleSaveCoupon} className="grid gap-3 sm:grid-cols-4">
          <input
            required
            type="text"
            placeholder="Code (e.g. SAVE20)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percent' | 'fixed')}
            className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed ($)</option>
          </select>
          <input
            required
            type="number"
            step="0.01"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0071e3] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Save Coupon
          </button>
        </form>

        <div className="grid gap-2 sm:grid-cols-2">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-2xl border border-black/10 p-3 text-xs"
            >
              <div>
                <span className="font-mono font-bold text-[#0071e3]">
                  {c.coupon_code}
                </span>{' '}
                — {c.discount_value}
                {c.discount_type === 'percent' ? '%' : '$'} (Used: {c.uses_count})
              </div>
              <button
                onClick={() => handleToggleCoupon(c.id)}
                className={`rounded-full px-2.5 py-1 font-semibold ${
                  c.is_active
                    ? 'bg-[#34c759]/15 text-[#34c759]'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {c.is_active ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveSettings}
          className="surface-card space-y-3 rounded-3xl p-5"
        >
          <h3 className="font-bold">Store, Homepage &amp; About Us Settings</h3>
          <input
            type="text"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            placeholder="Store Name"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={heroTitle}
            onChange={(e) => setHeroTitle(e.target.value)}
            placeholder="Hero Title"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={heroDesc}
            onChange={(e) => setHeroDesc(e.target.value)}
            placeholder="Hero Description"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={aboutTitle}
            onChange={(e) => setAboutTitle(e.target.value)}
            placeholder="About Us Title (អំពីយើង)"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={aboutDesc}
            onChange={(e) => setAboutDesc(e.target.value)}
            placeholder="About Us Description"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={aboutMission}
            onChange={(e) => setAboutMission(e.target.value)}
            placeholder="Our Mission"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={aboutVision}
            onChange={(e) => setAboutVision(e.target.value)}
            placeholder="Our Vision"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-[#1d1d1f] px-5 py-2 text-xs font-semibold text-white"
          >
            Save Store &amp; About Settings
          </button>
        </form>

        <form
          onSubmit={handlePublishAnnouncement}
          className="surface-card space-y-3 rounded-3xl p-5"
        >
          <h3 className="font-bold">Publish Storefront Announcement</h3>
          <input
            required
            type="text"
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement Title"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={2}
            value={annMsg}
            onChange={(e) => setAnnMsg(e.target.value)}
            placeholder="Message shown in customer notification bell"
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-full bg-[#0071e3] px-5 py-2 text-xs font-semibold text-white"
          >
            Broadcast Announcement
          </button>
        </form>
      </div>
    </div>
  );
}

interface AdminAccountRow {
  id: number;
  username: string;
  role: string;
  is_active: number;
}
interface GoogleAccRow {
  id: number;
  email: string;
  username: string;
}

export function SecurityTab() {
  const [admins, setAdmins] = useState<AdminAccountRow[]>([]);
  const [googleAccs, setGoogleAccs] = useState<GoogleAccRow[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'staff' | 'admin'>('staff');
  const [googleEmail, setGoogleEmail] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/security').then((r) => r.json());
    if (res.ok) {
      setAdmins(res.admins || []);
      setGoogleAccs(res.googleAccounts || []);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/security', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_admin',
        username: newUsername,
        password: newPassword,
        role: newRole,
        permissions: ['products', 'orders', 'inventory', 'customers', 'support'],
      }),
    });
    const d = await res.json();
    if (!d.ok) alert(d.error);
    else {
      setNewUsername('');
      setNewPassword('');
      void load();
    }
  }

  async function handleAddGoogle(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/security', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_google_account',
        email: googleEmail,
      }),
    });
    setGoogleEmail('');
    void load();
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateAdmin}
          className="surface-card space-y-3 rounded-3xl p-5"
        >
          <div className="flex items-center gap-2 font-bold">
            <Lock className="h-4 w-4 text-[#0071e3]" />
            <span>Create Staff / Admin Account</span>
          </div>
          <input
            required
            type="text"
            placeholder="Username"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as 'staff' | 'admin')}
            className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
          >
            <option value="staff">Staff</option>
            <option value="admin">Super Admin</option>
          </select>
          <button
            type="submit"
            className="rounded-full bg-[#0071e3] px-5 py-2 text-xs font-semibold text-white"
          >
            Create Account
          </button>
        </form>

        <form
          onSubmit={handleAddGoogle}
          className="surface-card space-y-3 rounded-3xl p-5"
        >
          <h3 className="font-bold">Authorized Admin Google Emails</h3>
          <div className="flex gap-2">
            <input
              required
              type="email"
              placeholder="admin@gmail.com"
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              className="flex-1 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white"
            >
              Link
            </button>
          </div>
          <div className="space-y-2 pt-2">
            {googleAccs.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-xl border border-black/10 px-3 py-2 text-xs"
              >
                <span>
                  {g.email} ({g.username})
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/security', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'remove_google_account',
                        id: g.id,
                      }),
                    });
                    void load();
                  }}
                  className="text-[#ff3b30]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </form>
      </div>

      <div className="surface-card overflow-x-auto rounded-3xl">
        <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
          Admin &amp; Staff Accounts ({admins.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-black/10 opacity-70">
            <tr>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5 font-semibold">{a.username}</td>
                <td className="px-4 py-2.5 uppercase">{a.role}</td>
                <td className="px-4 py-2.5">
                  {a.is_active ? 'Active' : 'Disabled'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
