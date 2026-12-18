import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { query } from '@/lib/db';
import { getCustomerSession } from '@/lib/auth';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: 'Stripe is not configured' },
      { status: 503 }
    );
  }

  try {
    const accountId = session.accountId || session.id;
    const rows = await query<RowDataPacket[]>(
      'SELECT id, name, email, stripe_customer_id FROM account WHERE id = ? LIMIT 1',
      [accountId]
    );
    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Account not found' },
        { status: 404 }
      );
    }

    const stripe = new Stripe(secretKey);
    let stripeCustomerId = rows[0].stripe_customer_id
      ? String(rows[0].stripe_customer_id)
      : '';

    if (!stripeCustomerId) {
      const cust = await stripe.customers.create({
        email: String(rows[0].email),
        name: String(rows[0].name),
        metadata: { account_id: String(accountId) },
      });
      stripeCustomerId = cust.id;
      await query<ResultSetHeader>(
        'UPDATE account SET stripe_customer_id = ? WHERE id = ?',
        [stripeCustomerId, accountId]
      );
    }

    const origin =
      request.headers.get('origin') ||
      `http://${request.headers.get('host') || 'localhost:3000'}`;

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'setup',
      ui_mode: 'embedded_page' as never,
      currency: 'usd',
      customer: stripeCustomerId,
      return_url: `${origin}/profile?setup_session_id={CHECKOUT_SESSION_ID}`,
    });

    return NextResponse.json({
      ok: true,
      clientSecret: checkoutSession.client_secret,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    });
  } catch (error) {
    console.error('POST /api/stripe/setup-card error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to initialize card setup' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const cardId = Number(body.id);
    const accountId = session.accountId || session.id;
    await query<ResultSetHeader>(
      'DELETE FROM account_payment_methods WHERE id = ? AND account_id = ?',
      [cardId, accountId]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/stripe/setup-card error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to remove card' },
      { status: 500 }
    );
  }
}
