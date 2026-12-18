import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { query } from '@/lib/db';
import { getCustomerSession } from '@/lib/auth';
import type { RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: 'Stripe is not configured on this server' },
      { status: 503 }
    );
  }

  try {
    const customer = await getCustomerSession();
    const body = await request.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const customerName = String(body.customer_name ?? customer?.name ?? '').trim();
    const phoneNumber = String(body.phone_number ?? '').trim();
    const location = String(body.location ?? '').trim();
    const couponCode = body.coupon_code
      ? String(body.coupon_code).trim().toUpperCase()
      : '';

    if (!customerName || !phoneNumber || !location || items.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Customer details and cart items are required' },
        { status: 400 }
      );
    }

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    const compactItems: Array<{ id: number; qty: number }> = [];

    for (const it of items) {
      const productId = Number(it.productId);
      const qty = Math.max(1, Math.floor(Number(it.quantity)));
      const rows = await query<RowDataPacket[]>(
        'SELECT id, name, price, stock FROM products WHERE id = ? LIMIT 1',
        [productId]
      );
      if (rows.length === 0) {
        return NextResponse.json(
          { ok: false, error: `Product #${productId} not found` },
          { status: 404 }
        );
      }
      const p = rows[0];
      if (Number(p.stock) < qty) {
        return NextResponse.json(
          { ok: false, error: `Insufficient stock for ${p.name}` },
          { status: 400 }
        );
      }

      compactItems.push({ id: Number(p.id), qty });
      lineItems.push({
        quantity: qty,
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(Number(p.price) * 100),
          product_data: {
            name: String(p.name),
          },
        },
      });
    }

    const origin =
      request.headers.get('origin') ||
      `http://${request.headers.get('host') || 'localhost:3000'}`;

    let stripeCustomerId: string | undefined;
    if (customer) {
      const accRows = await query<RowDataPacket[]>(
        'SELECT stripe_customer_id FROM account WHERE id = ? LIMIT 1',
        [customer.accountId || customer.id]
      ).catch(() => []);
      if (accRows[0]?.stripe_customer_id) {
        stripeCustomerId = String(accRows[0].stripe_customer_id);
      }
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      ui_mode: 'embedded_page' as never,
      line_items: lineItems,
      customer: stripeCustomerId,
      customer_email: stripeCustomerId ? undefined : customer?.email || undefined,
      return_url: `${origin}/orders?stripe_session_id={CHECKOUT_SESSION_ID}`,
      metadata: {
        account_id: customer ? String(customer.accountId || customer.id) : '',
        customer_name: customerName,
        phone_number: phoneNumber,
        location,
        coupon_code: couponCode,
        items_json: JSON.stringify(compactItems),
      },
    });

    return NextResponse.json({
      ok: true,
      clientSecret: session.client_secret,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
      sessionId: session.id,
    });
  } catch (error) {
    console.error('POST /api/stripe/checkout error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to create Stripe checkout session' },
      { status: 500 }
    );
  }
}
