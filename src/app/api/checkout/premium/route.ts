import { appUrl, getStripe, jsonError, premiumPriceId } from "@/lib/stripe";

export async function POST(request: Request) {
  try {
    const stripe = getStripe();
    const base = appUrl(request);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: premiumPriceId(), quantity: 1 }],
      customer_creation: "always",
      locale: "ja",
      metadata: { kind: "premium" },
      payment_intent_data: { metadata: { kind: "premium" } },
      success_url: `${base}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/?checkout=cancel`,
    });
    if (!session.url) return jsonError("no_session_url", 500);
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("[checkout/premium]", e);
    return jsonError("checkout_failed", 500, e);
  }
}
