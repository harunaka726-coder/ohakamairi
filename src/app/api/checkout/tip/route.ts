import { TIP_AMOUNTS, appUrl, getStripe, jsonError } from "@/lib/stripe";

export async function POST(request: Request) {
  let amount: unknown;
  try {
    ({ amount } = await request.json());
  } catch {
    return jsonError("invalid_body", 400);
  }
  if (
    typeof amount !== "number" ||
    !(TIP_AMOUNTS as readonly number[]).includes(amount)
  ) {
    return jsonError("invalid_amount", 400);
  }

  try {
    const stripe = getStripe();
    const base = appUrl(request);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      submit_type: "donate",
      locale: "ja",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "jpy",
            unit_amount: amount,
            product_data: { name: "お布施（運営支援）" },
          },
        },
      ],
      metadata: { kind: "tip" },
      payment_intent_data: { metadata: { kind: "tip" } },
      success_url: `${base}/?tip=thanks`,
      cancel_url: `${base}/?tab=settings`,
    });
    if (!session.url) return jsonError("no_session_url", 500);
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("[checkout/tip]", e);
    return jsonError("checkout_failed", 500, e);
  }
}
