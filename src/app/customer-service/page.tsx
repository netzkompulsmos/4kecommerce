'use client';

import React, { useState } from 'react';
import { Headphones, CheckCircle2, Send, Clock, ShieldCheck } from 'lucide-react';

export default function CustomerServicePage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error || 'Failed to send message');
        return;
      }
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Network error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left Info Column */}
        <div className="liquid-glass flex flex-col justify-between rounded-3xl p-6 sm:p-8 lg:col-span-2">
          <div className="space-y-4">
            <div className="inline-flex rounded-2xl bg-[#0071e3]/10 p-3 text-[#0071e3]">
              <Headphones className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              ជំនួយការអតិថិជន ២៤/៧
            </h1>
            <p className="text-sm leading-relaxed opacity-75">
              មានចម្ងល់អំពីការបញ្ជាទិញ ការទូទាត់ KHQR ឬផលិតផល? ផ្ញើសារមកយើងផ្ទាល់ ឬទាក់ទងតាម Telegram។
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div className="flex items-center gap-2.5 rounded-2xl border border-black/10 p-3">
                <Clock className="h-4 w-4 text-[#0071e3]" />
                <span>ឆ្លើយតបរហ័សក្នុងរយៈពេល ៥-១៥ នាទី</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-black/10 p-3">
                <ShieldCheck className="h-4 w-4 text-[#34c759]" />
                <span>ធានាដោះស្រាយបញ្ហាជូន ១០០%</span>
              </div>
            </div>
          </div>

          <a
            href="https://t.me/nate1234567890"
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#0088cc] px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
          >
            <Send className="h-4 w-4" />
            ជជែកផ្ទាល់តាម Telegram
          </a>
        </div>

        {/* Right Contact Form Column */}
        <div className="surface-card rounded-3xl p-6 sm:p-8 lg:col-span-3">
          {sent ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="mb-3 h-14 w-14 text-[#34c759]" />
              <h2 className="text-xl font-bold">សារត្រូវបានផ្ញើដោយជោគជ័យ!</h2>
              <p className="mt-1 text-sm opacity-75">
                ក្រុមការងាររបស់យើងនឹងឆ្លើយតបទៅអ្នកវិញក្នុងពេលឆាប់ៗ។
              </p>
              <button
                onClick={() => setSent(false)}
                className="mt-6 rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-semibold text-white"
              >
                ផ្ញើសារថ្មី
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold">ផ្ញើសារមកកាន់ក្រុមការងារ</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold opacity-70">
                    ឈ្មោះរបស់អ្នក (Your Name)
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="ឈ្មោះពេញ"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold opacity-70">
                    អ៊ីមែល (Email Address)
                  </label>
                  <input
                    required
                    type="email"
                    placeholder="you@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold opacity-70">
                  សាររបស់អ្នក (Message)
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="សរសេរបញ្ហា ឬលេខ Order របស់អ្នកនៅទីនេះ..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-transparent px-3.5 py-2.5 text-sm"
                />
              </div>
              {error && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#0071e3] py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? 'កំពុងផ្ញើ...' : 'ផ្ញើសារឥឡូវនេះ'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
