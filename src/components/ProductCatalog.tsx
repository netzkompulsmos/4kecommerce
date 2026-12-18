'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShoppingBag,
  Eye,
  X,
  Zap,
  ShieldCheck,
  QrCode,
  Headphones,
  Send,
} from 'lucide-react';
import { Product, useCart } from '@/context/CartContext';
import type { StoreSettings } from '@/lib/settings';

interface Props {
  initialProducts: Product[];
  settings: StoreSettings;
}

const CATEGORIES = [
  { id: 'all', label: 'ទាំងអស់' },
  { id: 'ai', label: 'AI Tools' },
  { id: 'design', label: 'Design & Art' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'social', label: 'Social & Other' },
] as const;

function matchCategory(name: string, cat: string): boolean {
  const n = name.toLowerCase();
  if (cat === 'all') return true;
  if (cat === 'ai')
    return /gpt|claude|gemini|ai|copilot|perplexity|midjourney|cursor/.test(n);
  if (cat === 'design')
    return /canva|adobe|photoshop|figma|capcut|design/.test(n);
  if (cat === 'entertainment')
    return /netflix|spotify|youtube|disney|prime|hbo|movie|music/.test(n);
  return !matchCategory(name, 'ai') &&
    !matchCategory(name, 'design') &&
    !matchCategory(name, 'entertainment');
}

export function ProductCatalog({ initialProducts, settings }: Props) {
  const { addItem } = useCart();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [greeting, setGreeting] = useState('សួស្តី');

  useEffect(() => {
    const h = new Date().getHours();
    if (h < 12) setGreeting('អរុណសួស្តី');
    else if (h < 18) setGreeting('ទិវាសួស្តី');
    else setGreeting('រាត្រីសួស្តី');
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProducts.filter((p) => {
      if (!matchCategory(p.name, category)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [initialProducts, search, category]);

  return (
    <div className="space-y-5 sm:space-y-10">
      {/* Apple HIG Hero Deck */}
      <section className="surface-card relative overflow-hidden rounded-2xl p-4 shadow-sm sm:rounded-3xl sm:p-10">
        <div className="mx-auto max-w-3xl space-y-2.5 text-center sm:space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3] sm:px-3 sm:py-1 sm:text-xs">
            {greeting} • {settings.store_name}
          </span>
          <h1 className="text-xl font-extrabold leading-snug tracking-tight sm:text-5xl">
            {settings.home_hero_title}
          </h1>
          <p className="mx-auto max-w-2xl line-clamp-2 text-xs leading-relaxed opacity-75 sm:line-clamp-none sm:text-base">
            {settings.home_hero_description}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-0.5 sm:gap-3 sm:pt-1">
            <a
              href="#catalog"
              className="rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 sm:px-6 sm:py-2.5 sm:text-sm"
            >
              ទិញទំនិញឥឡូវនេះ
            </a>
            <a
              href={settings.store_contact_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-semibold hover:bg-black/5 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              <Send className="h-3.5 w-3.5 text-[#0088cc] sm:h-4 sm:w-4" />
              Telegram Support
            </a>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 sm:gap-3 sm:pt-4">
            <div className="rounded-xl border border-black/10 p-2 text-center sm:rounded-2xl sm:p-3">
              <p className="text-sm font-extrabold text-[#0071e3] sm:text-lg">99.9%</p>
              <p className="text-[10px] opacity-70 sm:text-[11px]">Uptime</p>
            </div>
            <div className="rounded-xl border border-black/10 p-2 text-center sm:rounded-2xl sm:p-3">
              <p className="text-sm font-extrabold text-[#34c759] sm:text-lg">100%</p>
              <p className="text-[10px] opacity-70 sm:text-[11px]">Full Warranty</p>
            </div>
            <div className="rounded-xl border border-black/10 p-2 text-center sm:rounded-2xl sm:p-3">
              <p className="text-sm font-extrabold sm:text-lg">10K+</p>
              <p className="text-[10px] opacity-70 sm:text-[11px]">Customers</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Tabs */}
      <section id="catalog" className="space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកផលិតផល..."
              className="surface-card w-full rounded-full py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0071e3]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  category === cat.id
                    ? 'bg-[#1d1d1f] text-white'
                    : 'surface-card opacity-80 hover:opacity-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="surface-card rounded-3xl py-16 text-center text-sm opacity-65">
            រកមិនឃើញផលិតផលដែលអ្នកស្វែងរកទេ។
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <div
                  key={product.id}
                  className="surface-card group flex flex-col overflow-hidden rounded-3xl shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img
                      src={product.image || '/img/logo/icon.png'}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {outOfStock && (
                      <span className="absolute left-3 top-3 rounded-full bg-[#ff3b30] px-2.5 py-1 text-xs font-semibold text-white">
                        អស់ស្តុក
                      </span>
                    )}
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-slate-800 opacity-0 shadow-sm transition group-hover:opacity-100"
                      title="Quick View"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="line-clamp-1 text-base font-bold">
                      {product.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 flex-1 text-xs opacity-70">
                      {product.description || 'Quality verified item.'}
                    </p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-lg font-extrabold text-[#0071e3]">
                        {settings.currency_symbol}
                        {product.price.toFixed(2)}
                      </span>
                      <button
                        disabled={outOfStock}
                        onClick={() => addItem(product, 1)}
                        className="flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        ដាក់ចូលកន្ត្រក
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Trust Grid (4 Cards) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: Zap,
            title: 'ដឹកជញ្ជូនរហ័សទាន់ចិត្ត',
            desc: 'Instant Auto-Delivery & Same-day dispatch',
          },
          {
            icon: ShieldCheck,
            title: 'ធានាសុវត្ថិភាព ១០០%',
            desc: '100% Verified & Full Warranty',
          },
          {
            icon: QrCode,
            title: 'ទូទាត់តាម KHQR & ធនាគារ',
            desc: 'Bakong KHQR, ABA, Wing, ACLEDA, Visa',
          },
          {
            icon: Headphones,
            title: 'ជំនួយការ ២៤/៧',
            desc: '24/7 Telegram & Customer Support',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="surface-card flex items-start gap-3.5 rounded-2xl p-5"
          >
            <div className="rounded-xl bg-[#0071e3]/10 p-2.5 text-[#0071e3]">
              <item.icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">{item.title}</h3>
              <p className="mt-1 text-xs opacity-70">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Payment Partners Footer */}
      <section
        id="payments"
        className="surface-card rounded-3xl p-6 text-center"
      >
        <h2 className="text-sm font-bold uppercase tracking-wider opacity-70">
          ដៃគូទូទាត់ប្រាក់ផ្លូវការ (Official Payment Partners)
        </h2>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-6">
          <img src="/img/khqr.png" alt="Bakong KHQR" className="h-10 rounded-lg object-contain" />
          <img src="/img/aba.png" alt="ABA Bank" className="h-10 rounded-lg object-contain" />
          <img src="/img/wink.png" alt="Wing Bank" className="h-10 rounded-lg object-contain" />
          <img src="/img/aceleda.png" alt="ACLEDA Bank" className="h-10 rounded-lg object-contain" />
          <img src="/img/canadia.png" alt="Canadia Bank" className="h-10 rounded-lg object-contain" />
        </div>
      </section>

      {/* Quick View Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="surface-card relative w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={selectedProduct.image || '/img/logo/icon.png'}
              alt={selectedProduct.name}
              className="h-64 w-full object-cover bg-slate-100"
            />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl font-bold">{selectedProduct.name}</h2>
                <span className="text-xl font-extrabold text-[#0071e3]">
                  {settings.currency_symbol}
                  {selectedProduct.price.toFixed(2)}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed opacity-75">
                {selectedProduct.description}
              </p>
              <p className="mt-3 text-xs opacity-60">
                ស្តុកនៅសល់: {selectedProduct.stock}
              </p>
              <button
                disabled={selectedProduct.stock <= 0}
                onClick={() => {
                  addItem(selectedProduct, 1);
                  setSelectedProduct(null);
                }}
                className="mt-5 w-full rounded-full bg-[#0071e3] py-3 text-sm font-semibold text-white disabled:opacity-40"
              >
                {selectedProduct.stock > 0 ? 'ដាក់ចូលកន្ត្រក' : 'អស់ស្តុក'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
