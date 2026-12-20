import { getStripe, isPaidPremiumSession, jsonError } from "@/lib/stripe";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let email: unknown;
  try {
    ({ email } = await request.json());
  } catch {
    return jsonError("invalid_body", 400);
  }
  if (typeof email !== "string" || email.length > 254 || !EMAIL_RE.test(email.trim())) {
    return jsonError("invalid_email", 400);
  }

  try {
    const stripe = getStripe();
    const candidates = Array.from(new Set([email.trim(), email.trim().toLowerCase()]));
    for (const addr of candidates) {
      const sessions = await stripe.checkout.sessions.list({
        customer_details: { email: addr },
        status: "complete",
        limit: 100,
      });
      for (const s of sessions.data) {
        if (s.metadata?.kind !== "premium") continue;
        if (await isPaidPremiumSession(stripe, s)) {
          return Response.json({ premium: true });
        }
      }
    }
    return Response.json({ premium: false });
  } catch (e) {
    console.error("[checkout/restore]", e);
    return jsonError("restore_failed", 500, e);
  }
}
