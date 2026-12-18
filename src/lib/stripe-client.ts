import { loadStripe, StripeEmbeddedCheckout } from '@stripe/stripe-js';

let activeCheckout: StripeEmbeddedCheckout | null = null;
let lifecycleLock: Promise<void> = Promise.resolve();

export function mountEmbeddedCheckout(
  container: HTMLElement,
  publishableKey: string,
  clientSecret: string
): () => void {
  let cancelled = false;

  lifecycleLock = lifecycleLock
    .catch(() => {})
    .then(async () => {
      if (activeCheckout) {
        try {
          activeCheckout.destroy();
        } catch {
          // ignore
        }
        activeCheckout = null;
      }

      if (cancelled) return;

      const stripe = await loadStripe(publishableKey);
      if (!stripe || cancelled) return;

      const checkout = await stripe.createEmbeddedCheckoutPage({
        fetchClientSecret: async () => clientSecret,
      });

      if (cancelled) {
        try {
          checkout.destroy();
        } catch {
          // ignore
        }
        return;
      }

      activeCheckout = checkout;
      checkout.mount(container);
    });

  return () => {
    cancelled = true;
    lifecycleLock = lifecycleLock
      .catch(() => {})
      .then(() => {
        if (activeCheckout) {
          try {
            activeCheckout.destroy();
          } catch {
            // ignore
          }
          activeCheckout = null;
        }
      });
  };
}
