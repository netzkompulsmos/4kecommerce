import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';

function extractMeta(html: string, key: string): string {
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`,
      'i'
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`,
      'i'
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return m[1].trim();
  }
  return '';
}

export async function GET(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  const url = new URL(request.url).searchParams.get('url')?.trim() || '';
  if (!/^https?:\/\//i.test(url)) {
    return NextResponse.json(
      { ok: false, error: 'Valid HTTP/HTTPS URL is required' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `Remote server returned HTTP ${res.status}` },
        { status: 400 }
      );
    }

    const html = (await res.text()).slice(0, 300_000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);

    const name =
      extractMeta(html, 'og:title') ||
      extractMeta(html, 'twitter:title') ||
      (titleMatch?.[1]?.trim() ?? '');

    const description =
      extractMeta(html, 'og:description') ||
      extractMeta(html, 'description') ||
      '';

    const image =
      extractMeta(html, 'og:image') ||
      extractMeta(html, 'twitter:image') ||
      '';

    const priceStr =
      extractMeta(html, 'product:price:amount') ||
      extractMeta(html, 'og:price:amount') ||
      (html.match(/\$([0-9]+(?:\.[0-9]{1,2})?)/)?.[1] ?? '');

    return NextResponse.json({
      ok: true,
      data: {
        name,
        description,
        image,
        price: priceStr ? Number(priceStr) : null,
      },
    });
  } catch (error) {
    console.error('Scrape product error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to fetch product URL' },
      { status: 500 }
    );
  }
}
