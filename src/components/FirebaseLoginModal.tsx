'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, ShieldCheck } from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function FirebaseLoginModal({ isOpen, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleGoogleLogin() {
    setError(null);
    setLoading(true);
    try {
      const cfgRes = await fetch('/api/auth/firebase-config');
      const cfgData = await cfgRes.json();
      if (!cfgData.ok || !cfgData.configured) {
        setError('Firebase is not configured in .env');
        return;
      }

      const app =
        getApps().length > 0 ? getApps()[0] : initializeApp(cfgData.config);
      const auth = getAuth(app);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();

      const sessionRes = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const sessionData = await sessionRes.json();
      if (!sessionData.ok) {
        setError(sessionData.error || 'Failed to verify Google login');
        return;
      }

      onSuccess();
      onClose();
      if (sessionData.isAdmin) {
        window.location.href = '/admin';
      } else {
        window.location.reload();
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in cancelled or failed';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="surface-card relative w-full max-w-sm rounded-3xl p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 opacity-60 hover:opacity-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">ចូលប្រើប្រាស់ 4K STORE</h2>
          <p className="mt-1 text-xs opacity-70">
            ភ្ជាប់ជាមួយគណនី Google ដើម្បីទិញទំនិញ និងតាមដានការបញ្ជាទិញ
          </p>
        </div>

        <div className="mt-6 space-y-3">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {loading ? 'កំពុងភ្ជាប់...' : 'Continue with Google'}
          </button>

          {error && (
            <p className="rounded-xl bg-rose-50 p-3 text-center text-xs text-rose-600">
              {error}
            </p>
          )}

          <div className="pt-2 text-center">
            <Link
              href="/login"
              onClick={onClose}
              className="text-xs font-medium text-[#0071e3] hover:underline"
            >
              ឬ ចូលប្រើដោយ Username / Password →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
