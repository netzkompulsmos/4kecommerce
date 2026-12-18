'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Info,
  PackageSearch,
  Headphones,
  ShoppingCart,
  Bell,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  User,
  Menu,
  X,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { FirebaseLoginModal } from '@/components/FirebaseLoginModal';

interface CustomerUser {
  id: number;
  name: string;
  email: string;
  profile_picture?: string | null;
  local_avatar?: string | null;
}

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export function Navbar({ storeName = '4K STORE' }: { storeName?: string }) {
  const pathname = usePathname();
  const { totalItems, openCart } = useCart();
  const { mode, setMode } = useTheme();
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUserAndNotifs = () => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.user) setUser(d.user);
      })
      .catch(() => {});

    fetch('/api/notifications?role=user')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setNotifications(d.notifications || []);
          setUnreadCount(d.unread_count || 0);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadUserAndNotifs();
  }, []);

  async function markAllRead() {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'user', action: 'mark_all_read' }),
    });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
  }

  async function markOneRead(id: number) {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'user', action: 'mark_read', id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  function toggleNotifPanel() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) loadUserAndNotifs();
  }

  function cycleTheme() {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode(next);
  }

  const avatarUrl = user?.local_avatar || user?.profile_picture || null;

  if (pathname.startsWith('/admin')) {
    return null;
  }

  const desktopLinks = [
    { href: '/', label: 'ទំព័រដើម', icon: Home },
    { href: '/about', label: 'អំពីយើង', icon: Info },
    { href: '/orders', label: 'ការបញ្ជាទិញ', icon: PackageSearch },
    { href: '/customer-service', label: 'ជំនួយការ', icon: Headphones },
  ];

  return (
    <>
      {/* Top Navbar: Full on Desktop (md+), Minimal Brand-Only on Mobile (< md) */}
      <header className="sticky top-3 z-40 mx-auto max-w-7xl px-3 sm:px-6">
        <div className="liquid-glass flex items-center justify-between rounded-full px-4 py-2.5 shadow-lg max-md:w-fit">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/img/logo/logome.png"
              alt={storeName}
              className="h-8 w-8 rounded-full object-cover ring-1 ring-black/10 md:h-9 md:w-9"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-tight sm:text-base">
                  {storeName}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#0071e3]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0071e3]">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified
                </span>
              </div>
              <p className="hidden text-[11px] opacity-65 md:block">
                Curated Goods &amp; Digital
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
            {desktopLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition hover:text-[#0071e3] ${
                    active ? 'font-bold text-[#0071e3]' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              onClick={cycleTheme}
              title={`Theme: ${mode}`}
              className="flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1.5 text-xs font-medium hover:bg-black/5"
            >
              {mode === 'light' ? (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              ) : mode === 'dark' ? (
                <Moon className="h-3.5 w-3.5 text-sky-400" />
              ) : (
                <Monitor className="h-3.5 w-3.5 opacity-70" />
              )}
              <span className="capitalize">{mode}</span>
            </button>

            <div className="relative">
              <button
                onClick={toggleNotifPanel}
                className="relative rounded-full p-2 opacity-80 hover:bg-black/5 hover:opacity-100"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff3b30] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="surface-card absolute right-0 mt-2 w-80 rounded-2xl p-4 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase opacity-70">
                      ការជូនដំណឹង
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs font-medium text-[#0071e3] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs opacity-60">
                      មិនមានការជូនដំណឹងថ្មីទេ
                    </p>
                  ) : (
                    <div className="max-h-60 space-y-2 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.is_read) void markOneRead(n.id);
                          }}
                          className={`w-full rounded-xl p-2.5 text-left text-xs transition ${
                            n.is_read ? 'opacity-70' : 'bg-[#0071e3]/10 ring-1 ring-[#0071e3]/20'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="mt-1 leading-relaxed opacity-85">{n.message}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={openCart}
              className="relative flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>កន្ត្រក</span>
              {totalItems > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0071e3] px-1 text-[10px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>

            {user ? (
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-black/10 py-1 pl-1 pr-3 text-xs font-semibold hover:bg-black/5"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0071e3] font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="max-w-24 truncate">{user.name}</span>
              </Link>
            ) : (
              <button
                onClick={() => setLoginOpen(true)}
                className="rounded-full bg-[#0071e3] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile / Zoomed View: iOS Liquid Glass 4-Button Tab Bar + "More" Menu */}
      <nav
        aria-label="Mobile iOS Tab Bar"
        className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 md:hidden"
      >
        {/* "More" Popover Sheet */}
        {moreOpen && (
          <div className="surface-card mb-3 rounded-3xl p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-black/10 pb-2">
              <span className="text-xs font-bold uppercase opacity-65">
                ម៉ឺនុយបន្ថែម (More)
              </span>
              <button
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1 opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <Link
                href="/about"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2 rounded-2xl border border-black/10 p-3 hover:bg-black/5"
              >
                <Info className="h-4 w-4 text-[#0071e3]" />
                អំពីយើង
              </Link>
              <Link
                href="/customer-service"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2 rounded-2xl border border-black/10 p-3 hover:bg-black/5"
              >
                <Headphones className="h-4 w-4 text-[#0071e3]" />
                ជំនួយការ
              </Link>
              <Link
                href="/orders"
                onClick={() => setMoreOpen(false)}
                className="flex items-center gap-2 rounded-2xl border border-black/10 p-3 hover:bg-black/5"
              >
                <PackageSearch className="h-4 w-4 text-[#0071e3]" />
                ការបញ្ជាទិញ
              </Link>
              <button
                onClick={cycleTheme}
                className="flex items-center gap-2 rounded-2xl border border-black/10 p-3 text-left hover:bg-black/5"
              >
                {mode === 'light' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : mode === 'dark' ? (
                  <Moon className="h-4 w-4 text-sky-400" />
                ) : (
                  <Monitor className="h-4 w-4" />
                )}
                <span className="capitalize">Theme: {mode}</span>
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/10 pt-3">
              {user ? (
                <Link
                  href="/profile"
                  onClick={() => setMoreOpen(false)}
                  className="flex flex-1 items-center gap-2 rounded-2xl bg-[#0071e3]/10 px-3 py-2.5 text-xs font-semibold text-[#0071e3]"
                >
                  <User className="h-4 w-4" />
                  <span className="truncate">{user.name} (Profile)</span>
                </Link>
              ) : (
                <button
                  onClick={() => {
                    setMoreOpen(false);
                    setLoginOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0071e3] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <User className="h-4 w-4" />
                  Sign In with Google
                </button>
              )}

              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="flex items-center gap-1 rounded-2xl border border-black/10 px-3 py-2.5 text-xs font-semibold"
                >
                  <Bell className="h-4 w-4 text-[#ff3b30]" />
                  <span>{unreadCount}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 4-Button Liquid Glass Dock */}
        <div className="liquid-glass grid grid-cols-4 gap-1 rounded-[28px] p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.18)] ring-1 ring-white/30">
          <Link
            href="/"
            onClick={() => setMoreOpen(false)}
            className={`flex flex-col items-center justify-center rounded-2xl py-2 text-[10px] font-semibold transition ${
              pathname === '/'
                ? 'bg-[#0071e3] text-white shadow-sm'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Home className="h-4 w-4" />
            <span className="mt-0.5">ទំព័រដើម</span>
          </Link>

          <Link
            href="/orders"
            onClick={() => setMoreOpen(false)}
            className={`flex flex-col items-center justify-center rounded-2xl py-2 text-[10px] font-semibold transition ${
              pathname.startsWith('/orders')
                ? 'bg-[#0071e3] text-white shadow-sm'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            <PackageSearch className="h-4 w-4" />
            <span className="mt-0.5">ការបញ្ជាទិញ</span>
          </Link>

          <button
            onClick={() => {
              setMoreOpen(false);
              openCart();
            }}
            className="relative flex flex-col items-center justify-center rounded-2xl py-2 text-[10px] font-semibold opacity-80 transition hover:opacity-100"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="mt-0.5">កន្ត្រក</span>
            {totalItems > 0 && (
              <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0071e3] px-1 text-[9px] font-bold text-white">
                {totalItems}
              </span>
            )}
          </button>

          <button
            onClick={() => setMoreOpen(!moreOpen)}
            className={`relative flex flex-col items-center justify-center rounded-2xl py-2 text-[10px] font-semibold transition ${
              moreOpen
                ? 'bg-[#1d1d1f] text-white'
                : 'opacity-80 hover:opacity-100'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span className="mt-0.5">More</span>
            {unreadCount > 0 && (
              <span className="absolute right-4 top-1 h-2 w-2 rounded-full bg-[#ff3b30]" />
            )}
          </button>
        </div>
      </nav>

      <FirebaseLoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={loadUserAndNotifs}
      />
    </>
  );
}
