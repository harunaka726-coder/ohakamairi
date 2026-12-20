import Stripe from "stripe";

if (typeof window !== "undefined") {
  throw new Error("src/lib/stripe.ts must only be imported on the server.");
}

let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // Fetch-based client works on Cloudflare Workers as well as Node.
  if (!client) client = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
  return client;
}

export function premiumPriceId(): string {
  const id = process.env.STRIPE_PREMIUM_PRICE_ID;
  if (!id) throw new Error("STRIPE_PREMIUM_PRICE_ID is not set");
  return id;
}

export function appUrl(request: Request): string {
  // In dev, return to whatever host the browser used (localhost, LAN IP, tunnel).
  // request.url stays on localhost in dev, so trust the browser's Origin/Host instead.
  if (process.env.NODE_ENV !== "production") {
    const origin = request.headers.get("origin");
    if (origin) return origin;
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (host) return `http://${host}`;
    return new URL(request.url).origin;
  }
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");
  return fromEnv || new URL(request.url).origin;
}

export const TIP_AMOUNTS = [300, 500, 1000] as const;

export function jsonError(message: string, status: number, cause?: unknown) {
  return Response.json({ error: message, ...describeError(cause) }, { status });
}

/** Non-secret hints (Stripe error type/code, missing env) for diagnosing failures. */
function describeError(e: unknown): { reason?: string; code?: string } {
  if (!e) return {};
  if (e instanceof Stripe.errors.StripeError) {
    return { reason: e.type, code: e.code ?? e.param ?? undefined };
  }
  if (e instanceof Error && /is not set$/.test(e.message)) {
    return { reason: "config", code: e.message.split(" ")[0] };
  }
  return { reason: "unknown" };
}

/** Paid, premium-tagged, containing the premium price, and not refunded. */
export async function isPaidPremiumSession(
  stripe: Stripe,
  session: Stripe.Checkout.Session
): Promise<boolean> {
  if (session.mode !== "payment") return false;
  if (session.payment_status !== "paid") return false;
  if (session.metadata?.kind !== "premium") return false;

  const items = await stripe.checkout.sessions.listLineItems(session.id, {
    limit: 10,
  });
  const priceId = premiumPriceId();
  if (!items.data.some((li) => li.price?.id === priceId)) return false;

  const pi = session.payment_intent;
  const piId = typeof pi === "string" ? pi : pi?.id;
  if (piId) {
    const refunds = await stripe.refunds.list({ payment_intent: piId, limit: 10 });
    const refunded = refunds.data
      .filter((r) => r.status === "succeeded" || r.status === "pending")
      .reduce((sum, r) => sum + r.amount, 0);
    if (refunded > 0 && refunded >= (session.amount_total ?? 0)) return false;
  }
  return true;
}
