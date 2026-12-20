import { getStripe, isPaidPremiumSession, jsonError } from "@/lib/stripe";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return jsonError("invalid_session_id", 400);
  }
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const premium = await isPaidPremiumSession(stripe, session);
    return Response.json({ premium });
  } catch (e) {
    console.error("[checkout/verify]", e);
    return jsonError("verify_failed", 500, e);
  }
}
