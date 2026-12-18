import type { Metadata } from 'next';
import { Outfit, Kantumruy_Pro } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { Navbar } from '@/components/Navbar';
import { CartDrawer } from '@/components/CartDrawer';
import { ClientShell } from '@/components/ClientShell';
import { getStoreSettings } from '@/lib/settings';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
});

const kantumruy = Kantumruy_Pro({
  subsets: ['khmer', 'latin'],
  variable: '--font-kantumruy',
});

export const metadata: Metadata = {
  title: '4K STORE — Curated Goods & Digital',
  description: 'Next.js Full-Stack Storefront powered by MySQL',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStoreSettings();

  return (
    <html
      lang="km"
      className={`${outfit.variable} ${kantumruy.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var c=function(r){if(!r||!r.querySelectorAll)return;var els=r.querySelectorAll('[bis_skin_checked]');for(var i=0;i<els.length;i++)els[i].removeAttribute('bis_skin_checked');};c(document.documentElement);new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='attributes'&&m.attributeName==='bis_skin_checked'&&m.target&&m.target.removeAttribute){m.target.removeAttribute('bis_skin_checked');}else if(m.addedNodes){for(var j=0;j<m.addedNodes.length;j++)c(m.addedNodes[j]);}}}).observe(document.documentElement,{attributes:true,attributeFilter:['bis_skin_checked'],childList:true,subtree:true});}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <ClientShell>
          <ThemeProvider>
            <CartProvider>
              <Navbar storeName={settings.store_name} />
              <main className="mx-auto max-w-7xl px-4 pb-28 pt-5 sm:px-6 md:pb-8">
                {children}
              </main>
              <CartDrawer />
            </CartProvider>
          </ThemeProvider>
        </ClientShell>
      </body>
    </html>
  );
}
