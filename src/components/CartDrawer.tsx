'use client';

import React, { useEffect, useRef, useState } from 'react';
import { mountEmbeddedCheckout } from '@/lib/stripe-client';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  Upload,
  Clock,
  CreditCard,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [location, setLocation] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'stripe'>('online');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(120);

  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState<{
    reference: string;
    total: number;
  } | null>(null);
  const [stripeModal, setStripeModal] = useState<{
    clientSecret: string;
    publishableKey: string;
  } | null>(null);
  const stripeMountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!stripeModal || !stripeMountRef.current) return;
    return mountEmbeddedCheckout(
      stripeMountRef.current,
      stripeModal.publishableKey,
      stripeModal.clientSecret
    );
  }, [stripeModal]);

  useEffect(() => {
    if (!isOpen || paymentMethod !== 'online' || items.length === 0) return;
    setSecondsLeft(120);
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, paymentMethod, items.length]);

  if (!isOpen) return null;

  const finalTotal = Math.max(0, subtotal - discountAmount);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    setCouponMsg(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      const data = await res.json();
      if (!data.ok) {
        setDiscountAmount(0);
        setAppliedCoupon(null);
        setCouponMsg(data.error || 'Invalid coupon');
        return;
      }
      setDiscountAmount(data.coupon.discount_amount);
      setAppliedCoupon(data.coupon.code);
      setCouponMsg(
        `Applied ${data.coupon.code} (-$${data.coupon.discount_amount.toFixed(2)})`
      );
    } catch {
      setCouponMsg('Failed to validate coupon');
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (paymentMethod === 'stripe') {
        const res = await fetch('/api/stripe/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_name: customerName,
            phone_number: phoneNumber,
            location,
            coupon_code: appliedCoupon,
            items: items.map((it) => ({
              productId: it.product.id,
              quantity: it.quantity,
            })),
          }),
        });
        const data = await res.json();
        if (!data.ok || !data.clientSecret || !data.publishableKey) {
          setErrorMsg(data.error || 'Unable to start Stripe checkout');
          return;
        }
        setStripeModal({
          clientSecret: data.clientSecret,
          publishableKey: data.publishableKey,
        });
        return;
      }

      if (!receiptFile) {
        setErrorMsg('សូមបង្ហោះរូបភាពវិក្កយបត្រ (Payment Receipt) ជាមុនសិន!');
        return;
      }

      const formData = new FormData();
      formData.append('customer_name', customerName);
      formData.append('phone_number', phoneNumber);
      formData.append('location', location);
      formData.append('payment_method', 'online');
      if (appliedCoupon) formData.append('coupon_code', appliedCoupon);
      formData.append(
        'items',
        JSON.stringify(
          items.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          }))
        )
      );
      formData.append('receipt', receiptFile);

      const res = await fetch('/api/orders', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!data.ok) {
        setErrorMsg(data.error || 'Checkout failed');
        return;
      }

      setOrderSuccess({
        reference: data.order_reference,
        total: data.total,
      });
      clearCart();
      setDiscountAmount(0);
      setAppliedCoupon(null);
      setCouponCode('');
      setReceiptFile(null);
    } catch {
      setErrorMsg('Network error placing order');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="surface-card flex h-full w-full max-w-md flex-col shadow-2xl">
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <ShoppingBag className="h-5 w-5 text-[#0071e3]" />
            <span>កន្ត្រកទំនិញ (Your Cart)</span>
          </div>
          <button
            onClick={() => {
              setOrderSuccess(null);
              closeCart();
            }}
            className="rounded-full p-1.5 opacity-70 hover:bg-black/5 hover:opacity-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {orderSuccess ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="mb-3 h-14 w-14 text-[#34c759]" />
              <h3 className="text-xl font-bold">ការបញ្ជាទិញបានជោគជ័យ!</h3>
              <p className="mt-1 text-sm opacity-75">
                លេខកូដសម្គាល់:{' '}
                <span className="font-mono font-semibold text-[#0071e3]">
                  {orderSuccess.reference}
                </span>
              </p>
              <p className="mt-1 text-sm opacity-75">
                សរុប:{' '}
                <span className="font-semibold">
                  ${orderSuccess.total.toFixed(2)}
                </span>
              </p>
              <button
                onClick={() => {
                  setOrderSuccess(null);
                  closeCart();
                }}
                className="mt-6 rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-semibold text-white"
              >
                បន្តការទិញទំនិញ
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center opacity-60">
              កន្ត្រកទំនិញរបស់អ្នកនៅទទេ។
            </div>
          ) : (
            <div className="space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 rounded-2xl border border-black/10 p-3"
                >
                  <img
                    src={product.image || '/img/logo/icon.png'}
                    alt={product.name}
                    className="h-16 w-16 rounded-xl object-cover bg-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="truncate text-sm font-semibold">
                      {product.name}
                    </h4>
                    <p className="text-sm font-medium text-[#0071e3]">
                      ${product.price.toFixed(2)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="rounded-lg border border-black/15 p-1 hover:bg-black/5"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-sm font-medium">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        className="rounded-lg border border-black/15 p-1 hover:bg-black/5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeItem(product.id)}
                        className="ml-auto text-[#ff3b30]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <div className="border-t border-black/10 pt-4">
                <label className="text-xs font-medium opacity-70">
                  លេខកូដបញ្ចុះតម្លៃ (Promo Code)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-xl bg-[#1d1d1f] px-3.5 py-2 text-sm font-medium text-white"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className="mt-1 text-xs text-[#0071e3]">{couponMsg}</p>
                )}
              </div>

              <form
                onSubmit={handleCheckout}
                className="space-y-3 border-t border-black/10 pt-4"
              >
                <h4 className="text-sm font-semibold">ព័ត៌មានបញ្ជាទិញ</h4>
                <input
                  required
                  type="text"
                  placeholder="ឈ្មោះពេញ (Full Name)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <input
                  required
                  type="tel"
                  placeholder="លេខទូរស័ព្ទ (e.g. 012 345 678)"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />
                <input
                  required
                  type="text"
                  placeholder="ទីតាំង / ខេត្ត-ក្រុង (Location / Telegram)"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-black/15 bg-transparent px-3 py-2 text-sm"
                />

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`rounded-xl border p-2.5 text-xs font-semibold transition ${
                      paymentMethod === 'online'
                        ? 'border-[#e11928] bg-[#e11928]/10 text-[#e11928]'
                        : 'border-black/15 opacity-75'
                    }`}
                  >
                    Bakong KHQR
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('stripe')}
                    className={`flex items-center justify-center gap-1 rounded-xl border p-2.5 text-xs font-semibold transition ${
                      paymentMethod === 'stripe'
                        ? 'border-[#0071e3] bg-[#0071e3]/10 text-[#0071e3]'
                        : 'border-black/15 opacity-75'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Visa / Card
                  </button>
                </div>

                {paymentMethod === 'online' && (
                  <div className="rounded-2xl border border-[#e11928]/25 bg-[#e11928]/5 p-4 text-center">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#e11928]">
                      <span>ស្កេន KHQR ដើម្បីទូទាត់</span>
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="h-3.5 w-3.5" />
                        {mins}:{secs}
                      </span>
                    </div>
                    <img
                      src="/img/khqr.png"
                      alt="Bakong KHQR"
                      className="mx-auto h-44 w-44 rounded-xl bg-white p-1.5 object-contain shadow-xs"
                    />
                    <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#e11928]/50 bg-white/80 px-3 py-2.5 text-xs font-medium text-slate-800 hover:bg-white">
                      <Upload className="h-4 w-4 text-[#e11928]" />
                      <span className="truncate">
                        {receiptFile
                          ? receiptFile.name
                          : 'បង្ហោះវិក្កយបត្រ (Upload Receipt)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) =>
                          setReceiptFile(e.target.files?.[0] || null)
                        }
                      />
                    </label>
                  </div>
                )}

                {errorMsg && (
                  <p className="rounded-xl bg-rose-50 p-2.5 text-xs text-rose-700">
                    {errorMsg}
                  </p>
                )}

                <div className="space-y-1 border-t border-black/10 pt-3 text-sm">
                  <div className="flex justify-between opacity-75">
                    <span>សរុបបណ្តោះអាសន្ន</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#34c759]">
                      <span>បញ្ចុះតម្លៃ</span>
                      <span>-${discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold">
                    <span>ទឹកប្រាក់សរុប</span>
                    <span>${finalTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#0071e3] py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {submitting
                    ? 'កំពុងដំណើរការ...'
                    : paymentMethod === 'stripe'
                      ? `ទូទាត់តាមកាត ($${finalTotal.toFixed(2)})`
                      : `បញ្ជាទិញឥឡូវនេះ ($${finalTotal.toFixed(2)})`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Stripe Checkout Modal over blurred website */}
      {stripeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md">
          <div className="surface-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-black/10 pb-3">
              <div className="flex items-center gap-2 font-bold">
                <CreditCard className="h-5 w-5 text-[#0071e3]" />
                <span>បង់ប្រាក់តាម Visa / Mastercard</span>
              </div>
              <button
                onClick={() => setStripeModal(null)}
                className="rounded-full p-1.5 opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div ref={stripeMountRef} className="min-h-[420px]" />
          </div>
        </div>
      )}
    </div>
  );
}
