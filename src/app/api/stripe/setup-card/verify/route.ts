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
    const body = await request.json();
    const sessionId = String(body.session_id ?? '').trim();
    if (!sessionId) {
      return NextResponse.json(
        { ok: false, error: 'session_id is required' },
        { status: 400 }
      );
    }

    const stripe = new Stripe(secretKey);
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['setup_intent.payment_method'],
    });

    if (checkoutSession.status !== 'complete') {
      return NextResponse.json(
        { ok: false, error: 'Card setup not completed' },
        { status: 400 }
      );
    }

    const setupIntent = checkoutSession.setup_intent as Stripe.SetupIntent | null;
    const pm = setupIntent?.payment_method as Stripe.PaymentMethod | null;
    if (!pm || !pm.card) {
      return NextResponse.json(
        { ok: false, error: 'No card found in setup session' },
        { status: 400 }
      );
    }

    const accountId = session.accountId || session.id;
    const existing = await query<RowDataPacket[]>(
      'SELECT id FROM account_payment_methods WHERE account_id = ? AND provider_card_token = ? LIMIT 1',
      [accountId, pm.id]
    );

    if (existing.length === 0) {
      await query<ResultSetHeader>(
        `INSERT INTO account_payment_methods
         (account_id, provider, provider_card_token, card_brand, card_last4, card_exp_month, card_exp_year, is_default)
         VALUES (?, 'stripe', ?, ?, ?, ?, ?, 1)`,
        [
          accountId,
          pm.id,
          pm.card.brand,
          pm.card.last4,
          pm.card.exp_month,
          pm.card.exp_year,
        ]
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/stripe/setup-card/verify error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to save card' },
      { status: 500 }
    );
  }
}
