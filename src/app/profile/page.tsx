'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { mountEmbeddedCheckout } from '@/lib/stripe-client';
import {
  Camera,
  CheckCircle2,
  LogOut,
  Package,
  Save,
  AlertTriangle,
  CreditCard,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface ProfileData {
  id: number;
  name: string;
  email: string;
  profile_picture: string | null;
  local_avatar: string | null;
  cover_photo: string | null;
  bio: string | null;
  phone_number: string | null;
  sex: string | null;
  address: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
}

interface OrderRow {
  id: number;
  product_name: string;
  order_reference: string | null;
  quantity: number;
  unit_price: string | number;
  discount_amount: string | number;
  status: string;
  payment_status: string;
  customer_delivery_status: string | null;
  created_at: string;
}

interface SavedCard {
  id: number;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
  is_default: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [stripeSetupModal, setStripeSetupModal] = useState<{
    clientSecret: string;
    publishableKey: string;
  } | null>(null);
  const stripeSetupRef = useRef<HTMLDivElement | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sex, setSex] = useState('');
  const [address, setAddress] = useState('');
  const [bio, setBio] = useState('');
  const [fb, setFb] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const [pRes, oRes] = await Promise.all([
        fetch('/api/profile').then((r) => r.json()),
        fetch('/api/customer-orders').then((r) => r.json()),
      ]);
      if (!pRes.ok) {
        router.push('/login');
        return;
      }
      const p: ProfileData = pRes.profile;
      setProfile(p);
      setCards(pRes.cards || []);
      setName(p.name || '');
      setPhone(p.phone_number || '');
      setSex(p.sex || '');
      setAddress(p.address || '');
      setBio(p.bio || '');
      setFb(p.facebook_url || '');
      setTiktok(p.tiktok_url || '');

      if (oRes.ok) setOrders(oRes.orders || []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const setupSessionId = params.get('setup_session_id');
    if (setupSessionId) {
      fetch('/api/stripe/setup-card/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: setupSessionId }),
      })
        .then(() => {
          window.history.replaceState({}, '', '/profile');
          void loadProfile();
        })
        .catch(() => {});
    } else {
      void loadProfile();
    }
  }, [loadProfile]);

  useEffect(() => {
    if (!stripeSetupModal || !stripeSetupRef.current) return;
    return mountEmbeddedCheckout(
      stripeSetupRef.current,
      stripeSetupModal.publishableKey,
      stripeSetupModal.clientSecret
    );
  }, [stripeSetupModal]);

  async function handleOpenAddCard() {
    const res = await fetch('/api/stripe/setup-card', { method: 'POST' });
    const data = await res.json();
    if (!data.ok || !data.clientSecret || !data.publishableKey) {
      alert(data.error || 'Unable to start card setup');
      return;
    }
    setStripeSetupModal({
      clientSecret: data.clientSecret,
      publishableKey: data.publishableKey,
    });
  }

  async function handleRemoveCard(id: number) {
    await fetch('/api/stripe/setup-card', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    void loadProfile();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone_number: phone,
        sex,
        address,
        bio,
        facebook_url: fb,
        tiktok_url: tiktok,
      }),
    });
    const data = await res.json();
    setSaving(false);
    setSaveMsg(data.ok ? 'រក្សាទុកព័ត៌មានជោគជ័យ!' : data.error || 'Failed');
  }

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    const res = await fetch('/api/profile/avatar', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.ok) {
      setProfile((prev) =>
        prev ? { ...prev, local_avatar: data.local_avatar } : prev
      );
    }
  }

  async function handleCoverUpload(file: File | null) {
    if (!file) return;
    const fd = new FormData();
    fd.append('cover', file);
    const res = await fetch('/api/profile/cover', { method: 'POST', body: fd });
    const data = await res.json();
    if (data.ok) {
      setProfile((prev) =>
        prev ? { ...prev, cover_photo: data.cover_photo } : prev
      );
    }
  }

  async function handleDeliveryAction(
    orderId: number,
    action: 'confirm_received' | 'report_not_received'
  ) {
    await fetch('/api/customer-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: orderId, action }),
    });
    void loadProfile();
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  if (loading) {
    return <div className="py-16 text-center text-sm opacity-65">Loading profile...</div>;
  }

  if (!profile) return null;

  const avatar = profile.local_avatar || profile.profile_picture;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Cover + Avatar Card */}
      <div className="surface-card overflow-hidden rounded-3xl shadow-sm">
        <div className="relative h-44 bg-gradient-to-r from-[#0071e3] to-indigo-600">
          {profile.cover_photo && (
            <img
              src={profile.cover_photo}
              alt="Cover"
              className="h-full w-full object-cover"
            />
          )}
          <label className="absolute bottom-3 right-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs hover:bg-black/80">
            <Camera className="h-3.5 w-3.5" />
            Change Cover
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleCoverUpload(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6 pt-0">
          <div className="relative -mt-12 flex items-end gap-4">
            <div className="relative">
              {avatar ? (
                <img
                  src={avatar}
                  alt={profile.name}
                  className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-md bg-white"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-[#0071e3] text-2xl font-bold text-white shadow-md">
                  {profile.name.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-[#1d1d1f] p-1.5 text-white shadow">
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleAvatarUpload(e.target.files?.[0] || null)
                  }
                />
              </label>
            </div>
            <div className="pb-1">
              <h1 className="text-xl font-bold">{profile.name}</h1>
              <p className="text-xs opacity-70">{profile.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-semibold hover:bg-black/5"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form
        onSubmit={handleSave}
        className="surface-card space-y-4 rounded-3xl p-6"
      >
        <h2 className="text-lg font-bold">ព័ត៌មានផ្ទាល់ខ្លួន (Profile Info)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium opacity-70">Full Name</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium opacity-70">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium opacity-70">Gender</label>
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium opacity-70">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium opacity-70">Facebook URL</label>
            <input
              type="url"
              value={fb}
              onChange={(e) => setFb(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium opacity-70">TikTok URL</label>
            <input
              type="url"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium opacity-70">Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2 text-sm"
          />
        </div>
        {saveMsg && (
          <p className="text-xs font-medium text-[#34c759]">{saveMsg}</p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>

      {/* Saved Visa / Mastercard Section */}
      <div className="surface-card space-y-4 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-[#0071e3]" />
            <h2 className="text-lg font-bold">កាតធនាគារដែលបានរក្សាទុក (Visa / Card)</h2>
          </div>
          <button
            type="button"
            onClick={handleOpenAddCard}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Visa Card
          </button>
        </div>

        {cards.length === 0 ? (
          <p className="py-4 text-center text-xs opacity-65">
            មិនទាន់មានកាត Visa / Mastercard រក្សាទុកនៅឡើយទេ។
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {cards.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-2xl border border-black/10 p-4"
              >
                <div>
                  <p className="text-xs font-bold uppercase text-[#0071e3]">
                    {c.brand}
                  </p>
                  <p className="font-mono text-sm font-bold">
                    •••• •••• •••• {c.last4}
                  </p>
                  <p className="text-[11px] opacity-65">
                    Exp {String(c.exp_month).padStart(2, '0')}/{c.exp_year}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCard(c.id)}
                  className="rounded-lg p-2 text-[#ff3b30] hover:bg-rose-50"
                  title="Remove card"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order History */}
      <div className="surface-card space-y-4 rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-[#0071e3]" />
          <h2 className="text-lg font-bold">ប្រវត្តិការបញ្ជាទិញ (Order History)</h2>
        </div>

        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm opacity-60">
            មិនទាន់មានការបញ្ជាទិញនៅឡើយទេ។
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 p-4"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-[#0071e3]">
                    {o.order_reference || `#${o.id}`}
                  </p>
                  <p className="font-semibold">
                    {o.product_name} × {o.quantity}
                  </p>
                  <p className="text-xs opacity-70">
                    Total: $
                    {(
                      Number(o.unit_price) * o.quantity -
                      Number(o.discount_amount || 0)
                    ).toFixed(2)}{' '}
                    • Status: {o.status}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {o.customer_delivery_status === 'success' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#34c759]/15 px-3 py-1 text-xs font-semibold text-[#34c759]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      បានទទួលទំនិញ
                    </span>
                  ) : o.customer_delivery_status === 'failed' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ff3b30]/15 px-3 py-1 text-xs font-semibold text-[#ff3b30]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      មិនទាន់ទទួលបាន
                    </span>
                  ) : (
                    <>
                      <button
                        onClick={() =>
                          handleDeliveryAction(o.id, 'confirm_received')
                        }
                        className="rounded-full bg-[#34c759] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        បានទទួល
                      </button>
                      <button
                        onClick={() =>
                          handleDeliveryAction(o.id, 'report_not_received')
                        }
                        className="rounded-full border border-[#ff3b30]/40 px-3 py-1.5 text-xs font-semibold text-[#ff3b30]"
                      >
                        រាយការណ៍
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Embedded Stripe Add Visa Card Modal */}
      {stripeSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md">
          <div className="surface-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-black/10 pb-3">
              <div className="flex items-center gap-2 font-bold">
                <CreditCard className="h-5 w-5 text-[#0071e3]" />
                <span>បន្ថែមកាត Visa / Mastercard</span>
              </div>
              <button
                onClick={() => setStripeSetupModal(null)}
                className="rounded-full p-1.5 opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div ref={stripeSetupRef} className="min-h-[400px]" />
          </div>
        </div>
      )}
    </div>
  );
}
