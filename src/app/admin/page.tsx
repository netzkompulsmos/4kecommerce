'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Package,
  ShoppingCart,
  MessageSquare,
  Plus,
  Trash2,
  LogOut,
  BarChart3,
  Users,
  Settings,
  Lock,
  Boxes,
  Download,
  Link2,
  Upload,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  LayoutDashboard,
  Bell,
  History,
  Database,
  Tag,
  Home,
  Send,
} from 'lucide-react';
import type { Product } from '@/context/CartContext';
import { FirebaseLoginModal } from '@/components/FirebaseLoginModal';
import {
  InventoryTab,
  CustomersTab,
  ReportsTab,
  PromotionsAndSettingsTab,
  SecurityTab,
} from '@/components/admin/AdminExtraTabs';

interface AdminUser {
  id: number;
  username: string;
  role: string;
}

interface AdminOrder {
  id: number;
  order_reference: string | null;
  product_name: string;
  customer_name: string;
  phone_number: string;
  location: string;
  quantity: number;
  unit_price: string | number;
  discount_amount: string | number;
  payment_method: string | null;
  status: string;
  payment_status: string;
  receipt_filename: string | null;
  receipt_mime: string | null;
  has_receipt_data?: number;
  created_at: string;
}

interface OrderHistoryRow {
  id: number;
  event_type: string;
  old_value: string | null;
  new_value: string | null;
  note: string | null;
  actor: string;
  created_at: string;
}

interface ProductActivityRow {
  id: number;
  product_id: number;
  product_name: string;
  action: string;
  details: string | null;
  actor: string;
  created_at: string;
}

interface AdminNotificationRow {
  id: number;
  type: string;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

interface AdminMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  created_at: string;
}

interface DashboardKpis {
  unitsToday: number;
  unitsYesterday: number;
  revenueToday: number;
  profitToday: number;
  totalProducts: number;
  totalStockUnits: number;
  lowStockCount: number;
}

type AdminSection =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'login-history'
  | 'messages'
  | 'reports'
  | 'promotions'
  | 'homepage'
  | 'notifications'
  | 'security'
  | 'backup'
  | 'settings';

export default function AdminPage() {
  const [mounted, setMounted] = useState(false);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [googleModalOpen, setGoogleModalOpen] = useState(false);

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [productActivity, setProductActivity] = useState<ProductActivityRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [adminNotifs, setAdminNotifs] = useState<AdminNotificationRow[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  // Add Product + Scraper
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [scraping, setScraping] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCostPrice, setNewCostPrice] = useState('');
  const [newStock, setNewStock] = useState('10');
  const [newImage, setNewImage] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Order Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryRow[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [orderActionMsg, setOrderActionMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [dashRes, prodRes, ordRes, msgRes, notifRes] = await Promise.all([
      fetch('/api/admin/dashboard', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/products', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/orders', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/messages', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/notifications?role=admin', { cache: 'no-store' }).then((r) => r.json()),
    ]);
    if (dashRes.ok) {
      setKpis(dashRes.kpis);
      setProductActivity(dashRes.productActivity || []);
    }
    if (prodRes.ok) setProducts(prodRes.products || []);
    if (ordRes.ok) setOrders(ordRes.orders || []);
    if (msgRes.ok) setMessages(msgRes.messages || []);
    if (notifRes.ok) {
      setAdminNotifs(notifRes.notifications || []);
      setUnreadNotifs(notifRes.unread_count || 0);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    fetch('/api/admin/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.admin) {
          setAdmin(d.admin);
          void loadData();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadData]);

  if (!mounted) {
    return null;
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!data.ok) {
      setLoginError(data.error || 'Login failed');
      return;
    }
    setAdmin(data.admin);
    void loadData();
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAdmin(null);
  }

  async function handleMarkAllNotifsRead() {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'admin', action: 'mark_all_read' }),
    });
    setUnreadNotifs(0);
    setAdminNotifs((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  }

  async function handleScrapeUrl() {
    if (!scrapeUrl.trim()) return;
    setScraping(true);
    try {
      const res = await fetch(
        `/api/admin/scrape-product?url=${encodeURIComponent(scrapeUrl.trim())}`
      );
      const data = await res.json();
      if (data.ok && data.data) {
        if (data.data.name) setNewName(data.data.name);
        if (data.data.description) setNewDesc(data.data.description);
        if (data.data.image) setNewImage(data.data.image);
        if (data.data.price) setNewCostPrice(String(data.data.price));
      } else {
        alert(data.error || 'Could not scrape URL');
      }
    } finally {
      setScraping(false);
    }
  }

  async function handleProductImageUpload(file: File | null) {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    const res = await fetch('/api/admin/products/upload', {
      method: 'POST',
      body: fd,
    });
    const data = await res.json();
    if (data.ok) setNewImage(data.url);
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName,
        price: Number(newPrice),
        cost_price: newCostPrice ? Number(newCostPrice) : null,
        stock: Number(newStock),
        image: newImage,
        description: newDesc,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setNewName('');
      setNewPrice('');
      setNewCostPrice('');
      setNewStock('10');
      setNewImage('');
      setNewDesc('');
      setScrapeUrl('');
      void loadData();
    }
  }

  async function handleUpdateStock(id: number, stock: number) {
    await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock: Math.max(0, stock) }),
    });
    void loadData();
  }

  async function handleDeleteProduct(id: number) {
    if (!confirm('Delete this product?')) return;
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    void loadData();
  }

  async function openOrderDetails(order: AdminOrder) {
    setOrderActionMsg(null);
    setSelectedOrder(order);
    const res = await fetch(`/api/admin/orders/${order.id}`).then((r) => r.json());
    if (res.ok) setOrderHistory(res.history || []);
  }

  async function handleOrderAction(
    id: number,
    action: string,
    extra: Record<string, unknown> = {}
  ) {
    setOrderActionMsg(null);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...extra }),
    });
    const data = await res.json();
    if (!data.ok) {
      setOrderActionMsg(`Error: ${data.error || 'Action failed'}`);
      return;
    }
    setOrderActionMsg(`Updated (${action.replace(/_/g, ' ')}) & notified user!`);
    await loadData();
    if (selectedOrder?.id === id) {
      const det = await fetch(`/api/admin/orders/${id}`).then((r) => r.json());
      if (det.ok) {
        setSelectedOrder(det.order);
        setOrderHistory(det.history || []);
      }
    }
  }

  async function handleSendToTelegram(id: number) {
    setOrderActionMsg('Sending to Telegram...');
    const res = await fetch(`/api/admin/orders/${id}/telegram`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!data.ok) {
      setOrderActionMsg(`Telegram error: ${data.error || 'Failed to send'}`);
      return;
    }
    setOrderActionMsg('Order sent to Telegram bot successfully!');
    if (selectedOrder?.id === id) {
      const det = await fetch(`/api/admin/orders/${id}`).then((r) => r.json());
      if (det.ok) setOrderHistory(det.history || []);
    }
  }

  async function handleDeleteMessage(id: number) {
    await fetch(`/api/messages/${id}`, { method: 'DELETE' });
    void loadData();
  }

  if (checkingAuth) {
    return (
      <div className="py-16 text-center text-sm opacity-65">
        Checking admin session...
      </div>
    );
  }

  if (!admin) {
    return (
      <>
        <div className="surface-card mx-auto max-w-md rounded-3xl p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#0071e3]" />
            <div>
              <h1 className="text-xl font-bold">4K STORE Admin Portal</h1>
              <p className="text-xs opacity-65">Sign in to manage your store</p>
            </div>
          </div>
          <form onSubmit={handleLogin} className="space-y-3.5">
            <input
              required
              type="text"
              placeholder="Admin Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
            />
            {loginError && (
              <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              className="w-full rounded-full bg-[#1d1d1f] py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Sign In with Password
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs opacity-50">
            <div className="h-px flex-1 bg-current" />
            <span>OR</span>
            <div className="h-px flex-1 bg-current" />
          </div>

          <button
            onClick={() => setGoogleModalOpen(true)}
            className="w-full rounded-full border border-black/15 py-2.5 text-sm font-semibold hover:bg-black/5"
          >
            Sign In with Authorized Google Account
          </button>
        </div>

        <FirebaseLoginModal
          isOpen={googleModalOpen}
          onClose={() => setGoogleModalOpen(false)}
          onSuccess={() => window.location.reload()}
        />
      </>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (o.order_reference || '').toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.phone_number.toLowerCase().includes(q)
    );
  });

  const workspaceNav: Array<{ id: AdminSection; label: string; icon: React.ElementType }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'login-history', label: 'Login history', icon: History },
    { id: 'messages', label: 'Support Inbox', icon: MessageSquare },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const settingsSubnav: Array<{ id: AdminSection; label: string; icon: React.ElementType }> = [
    { id: 'promotions', label: 'Promotions', icon: Tag },
    { id: 'homepage', label: 'Homepage', icon: Home },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Staff & Security', icon: Lock },
    { id: 'backup', label: 'Database Backup', icon: Database },
    { id: 'settings', label: 'Store Settings', icon: Settings },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      {/* Old PHP-style Left Sidebar */}
      <aside className="surface-card flex h-fit flex-col justify-between rounded-3xl p-4 shadow-sm lg:sticky lg:top-20">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/img/logo/icon.png"
                alt="4K STORE"
                className="h-9 w-9 rounded-xl object-cover"
              />
              <div className="leading-tight">
                <p className="text-sm font-extrabold">4K STORE</p>
                <p className="text-[11px] opacity-65">Admin Portal</p>
              </div>
            </div>

            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative rounded-full p-2 hover:bg-black/5"
                title="Admin Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="surface-card absolute left-0 z-30 mt-2 w-72 rounded-2xl p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <strong>Notifications</strong>
                    {unreadNotifs > 0 && (
                      <button
                        onClick={handleMarkAllNotifsRead}
                        className="text-[#0071e3] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto text-xs">
                    {adminNotifs.length === 0 ? (
                      <p className="py-3 text-center opacity-60">No notifications</p>
                    ) : (
                      adminNotifs.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-2 ${
                            n.is_read ? 'opacity-65' : 'bg-[#0071e3]/10'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="opacity-80">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider opacity-50">
              Workspace
            </p>
            <nav className="space-y-1">
              {workspaceNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    section === item.id
                      ? 'bg-[#0071e3] text-white'
                      : 'opacity-80 hover:bg-black/5 hover:opacity-100'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div>
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider opacity-50">
              Settings
            </p>
            <nav className="space-y-1">
              {settingsSubnav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    section === item.id
                      ? 'bg-[#0071e3] text-white'
                      : 'opacity-80 hover:bg-black/5 hover:opacity-100'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="mt-6 border-t border-black/10 pt-3">
          <p className="mb-2 px-2 text-[11px] opacity-65">
            Signed in as <b>{admin.username}</b> ({admin.role})
          </p>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#ff3b30] hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="min-w-0 space-y-6">
        {/* Dashboard */}
        {section === 'dashboard' && (
          <div className="space-y-6">
            {kpis && (
              <>
                {kpis.lowStockCount > 0 && (
                  <div className="flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    <span>
                      ⚠️ <b>Low Stock Alert:</b> {kpis.lowStockCount} product(s) are at or below threshold.
                    </span>
                    <button
                      onClick={() => setSection('inventory')}
                      className="font-bold underline"
                    >
                      Manage Inventory →
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  <div className="surface-card rounded-3xl p-5">
                    <p className="text-xs opacity-65">Units Sold Today</p>
                    <p className="mt-1 text-2xl font-extrabold">{kpis.unitsToday}</p>
                    <p className="mt-1 text-[11px] opacity-60">
                      Yesterday: {kpis.unitsYesterday}
                    </p>
                  </div>
                  <div className="surface-card rounded-3xl p-5">
                    <p className="text-xs opacity-65">Net Verified Revenue</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#34c759]">
                      ${kpis.revenueToday.toFixed(2)}
                    </p>
                    <p className="mt-1 text-[11px] opacity-60">
                      Est. Profit: ${kpis.profitToday.toFixed(2)}
                    </p>
                  </div>
                  <div className="surface-card rounded-3xl p-5">
                    <p className="text-xs opacity-65">Catalog &amp; Stock</p>
                    <p className="mt-1 text-2xl font-extrabold">{kpis.totalProducts}</p>
                    <p className="mt-1 text-[11px] opacity-60">
                      Total Units: {kpis.totalStockUnits}
                    </p>
                  </div>
                  <div className="surface-card rounded-3xl p-5">
                    <p className="text-xs opacity-65">Low Stock Items</p>
                    <p className="mt-1 text-2xl font-extrabold text-amber-500">
                      {kpis.lowStockCount}
                    </p>
                    <p className="mt-1 text-[11px] opacity-60">Needs restock</p>
                  </div>
                </div>
              </>
            )}

            <div className="grid gap-6 xl:grid-cols-2">
              <div className="surface-card overflow-x-auto rounded-3xl">
                <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
                  Recent Online Orders
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-black/10 opacity-70">
                    <tr>
                      <th className="px-4 py-3">Ref</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-2.5 font-mono text-[#0071e3]">
                          {o.order_reference || `#${o.id}`}
                        </td>
                        <td className="px-4 py-2.5">{o.customer_name}</td>
                        <td className="px-4 py-2.5">
                          {o.product_name} × {o.quantity}
                        </td>
                        <td className="px-4 py-2.5 font-semibold">{o.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="surface-card overflow-x-auto rounded-3xl">
                <div className="border-b border-black/10 px-5 py-3 font-bold text-sm">
                  Product Activity Log
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-black/10 opacity-70">
                    <tr>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Actor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5">
                    {productActivity.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center opacity-60">
                          No recent product activity
                        </td>
                      </tr>
                    ) : (
                      productActivity.slice(0, 10).map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5 font-medium">{a.product_name}</td>
                          <td className="px-4 py-2.5">{a.action}</td>
                          <td className="px-4 py-2.5 opacity-70">{a.actor}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Products */}
        {section === 'products' && (
          <div className="space-y-6">
            <div className="surface-card space-y-4 rounded-3xl p-5">
              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  placeholder="Paste product URL to auto-fill (Scraper)..."
                  value={scrapeUrl}
                  onChange={(e) => setScrapeUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleScrapeUrl}
                  disabled={scraping}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {scraping ? 'Scraping...' : 'Auto-Fill URL'}
                </button>
              </div>

              <form onSubmit={handleAddProduct} className="grid gap-3 sm:grid-cols-6">
                <input
                  required
                  type="text"
                  placeholder="Product Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="Sale Price ($)"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Cost Price ($)"
                  value={newCostPrice}
                  onChange={(e) => setNewCostPrice(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Stock"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-black/25 px-3 py-2 text-xs font-medium hover:bg-black/5">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Img
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleProductImageUpload(e.target.files?.[0] || null)
                    }
                  />
                </label>
                <input
                  type="text"
                  placeholder="Image URL"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm sm:col-span-3"
                />
                <button
                  type="submit"
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0071e3] px-4 py-2 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </button>
              </form>
            </div>

            <div className="surface-card overflow-x-auto rounded-3xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/10 opacity-70">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Cost</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                      <td className="px-4 py-2.5">${p.price.toFixed(2)}</td>
                      <td className="px-4 py-2.5 opacity-70">
                        {p.cost_price ? `$${Number(p.cost_price).toFixed(2)}` : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleUpdateStock(p.id, p.stock - 1)}
                            className="rounded border border-black/15 px-2 py-0.5"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-mono">{p.stock}</span>
                          <button
                            onClick={() => handleUpdateStock(p.id, p.stock + 1)}
                            className="rounded border border-black/15 px-2 py-0.5"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="rounded-lg p-1.5 text-[#ff3b30] hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders */}
        {section === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Search orders by ref, customer name, or phone..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="surface-card w-full max-w-md rounded-full px-4 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => void loadData()}
                className="rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                ↻ Refresh Orders
              </button>
            </div>

            <div className="surface-card overflow-x-auto rounded-3xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/10 opacity-70">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Ordered At</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 font-mono text-[#0071e3]">
                        {o.order_reference || `#${o.id}`}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold">{o.customer_name}</div>
                        <div className="opacity-65">{o.phone_number}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        {o.product_name} × {o.quantity}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        $
                        {(
                          Number(o.unit_price) * o.quantity -
                          Number(o.discount_amount || 0)
                        ).toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap opacity-70">
                        {new Date(o.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-black/5 px-2 py-0.5 font-semibold">
                          {o.payment_status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <select
                          value={o.status}
                          onChange={(e) =>
                            handleOrderAction(o.id, 'change_order_status', {
                              status: e.target.value,
                            })
                          }
                          className="rounded-lg border border-black/15 bg-transparent px-2 py-1"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Paid">Paid</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => openOrderDetails(o)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0071e3]/10 px-2.5 py-1 font-semibold text-[#0071e3]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'inventory' && <InventoryTab />}
        {(section === 'customers' || section === 'login-history') && (
          <CustomersTab />
        )}
        {section === 'reports' && <ReportsTab />}
        {(section === 'promotions' ||
          section === 'homepage' ||
          section === 'settings') && <PromotionsAndSettingsTab />}
        {section === 'security' && <SecurityTab />}

        {section === 'notifications' && (
          <div className="surface-card space-y-4 rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Admin Notifications ({adminNotifs.length})</h2>
              <button
                onClick={handleMarkAllNotifsRead}
                className="text-xs font-semibold text-[#0071e3] hover:underline"
              >
                Mark all read
              </button>
            </div>
            <div className="space-y-2">
              {adminNotifs.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl border border-black/10 p-3 text-xs ${
                    n.is_read ? 'opacity-70' : 'bg-[#0071e3]/10'
                  }`}
                >
                  <p className="font-bold">{n.title}</p>
                  <p className="mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'backup' && (
          <div className="surface-card space-y-4 rounded-3xl p-6">
            <h2 className="text-lg font-bold">Database Backup</h2>
            <p className="text-sm opacity-75">
              Download a full JSON snapshot of all tables in your `ecommerce` MySQL database.
            </p>
            <a
              href="/api/admin/backup"
              className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Download className="h-4 w-4" />
              Create &amp; Download Backup
            </a>
          </div>
        )}

        {section === 'messages' && (
          <div className="space-y-3">
            {messages.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center text-sm opacity-60">
                No customer messages yet.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="surface-card flex items-start justify-between gap-4 rounded-3xl p-5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{m.name}</span>
                      <span className="text-xs opacity-65">{m.email}</span>
                    </div>
                    <p className="mt-2 text-sm opacity-85">{m.message}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteMessage(m.id)}
                    className="rounded-lg p-2 text-[#ff3b30] hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Order Detail Review Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="surface-card relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 opacity-70 hover:opacity-100"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-lg font-bold">
              Order {selectedOrder.order_reference || `#${selectedOrder.id}`}
            </h2>
            <div className="mt-2 rounded-2xl border border-black/10 p-3 text-xs space-y-1">
              <p>
                <b>Customer:</b> {selectedOrder.customer_name} •{' '}
                {selectedOrder.phone_number}
              </p>
              <p>
                <b>Location:</b> {selectedOrder.location}
              </p>
              <p>
                <b>Item:</b> {selectedOrder.product_name} ×{' '}
                {selectedOrder.quantity} —{' '}
                <b className="text-[#0071e3]">
                  $
                  {(
                    Number(selectedOrder.unit_price) * selectedOrder.quantity -
                    Number(selectedOrder.discount_amount || 0)
                  ).toFixed(2)}
                </b>
              </p>
              <p>
                <b>Status:</b> {selectedOrder.status} • <b>Payment:</b>{' '}
                {selectedOrder.payment_status}
              </p>
              <p>
                <b>Ordered At:</b>{' '}
                {new Date(selectedOrder.created_at).toLocaleString()}
              </p>
            </div>

            {(selectedOrder.receipt_filename || selectedOrder.has_receipt_data) && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase opacity-65">
                    Payment Receipt Preview
                  </p>
                  <a
                    href={`/api/admin/receipt/${selectedOrder.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#0071e3] hover:underline"
                  >
                    Open Full Size ↗
                  </a>
                </div>
                {selectedOrder.receipt_mime === 'application/pdf' ||
                (selectedOrder.receipt_filename || '').toLowerCase().endsWith('.pdf') ? (
                  <iframe
                    src={`/api/admin/receipt/${selectedOrder.id}`}
                    title="Receipt PDF Preview"
                    className="h-72 w-full rounded-2xl border border-black/10 bg-white"
                  />
                ) : (
                  <img
                    src={`/api/admin/receipt/${selectedOrder.id}`}
                    alt="Uploaded Receipt"
                    className="max-h-80 w-full rounded-2xl border border-black/10 bg-slate-50 object-contain"
                  />
                )}
              </div>
            )}

            <div className="mt-4 space-y-2">
              <input
                type="text"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder="កំណត់ចំណាំ / ពេលវេលាដឹកជញ្ជូន (ឧ. J&T ដល់ថ្ងៃស្អែក ម៉ោង 2PM)..."
                className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    handleOrderAction(selectedOrder.id, 'verify_payment', {
                      note: deliveryNote,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#34c759] px-4 py-2 text-xs font-semibold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verify Payment
                </button>
                <button
                  onClick={() =>
                    handleOrderAction(selectedOrder.id, 'reject_payment', {
                      note: deliveryNote,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#ff3b30] px-4 py-2 text-xs font-semibold text-white"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject Payment
                </button>
                <button
                  onClick={() =>
                    handleOrderAction(selectedOrder.id, 'confirm_delivery', {
                      note: deliveryNote,
                    })
                  }
                  className="rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white"
                >
                  Confirm Delivery &amp; Notify
                </button>
                <button
                  onClick={() => handleSendToTelegram(selectedOrder.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0088cc] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send to Telegram
                </button>
              </div>
              {orderActionMsg && (
                <p className="rounded-xl bg-[#0071e3]/10 px-3 py-2 text-xs font-semibold text-[#0071e3]">
                  {orderActionMsg}
                </p>
              )}
            </div>

            <div className="mt-5 border-t border-black/10 pt-4">
              <h3 className="mb-2 text-xs font-bold uppercase opacity-65">
                Order Timeline
              </h3>
              <div className="space-y-2 text-xs">
                {orderHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-xl bg-black/5 px-3 py-2"
                  >
                    <span>
                      <b>{h.event_type}</b>: {h.new_value || h.note || ''}
                    </span>
                    <span className="opacity-65">{h.actor}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
