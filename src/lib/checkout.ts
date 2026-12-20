async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return (await res.json()) as T;
}

async function redirectTo(url: string, body?: unknown): Promise<void> {
  const { url: checkoutUrl } = await postJson<{ url: string }>(url, body);
  window.location.assign(checkoutUrl);
}

export function startPremiumCheckout(): Promise<void> {
  return redirectTo("/api/checkout/premium");
}

export function startTipCheckout(amount: number): Promise<void> {
  return redirectTo("/api/checkout/tip", { amount });
}

export async function verifyPremiumSession(sessionId: string): Promise<boolean> {
  const res = await fetch(
    `/api/checkout/verify?session_id=${encodeURIComponent(sessionId)}`
  );
  if (!res.ok) throw new Error(`verify ${res.status}`);
  const { premium } = (await res.json()) as { premium: boolean };
  return premium === true;
}

export async function restorePremium(email: string): Promise<boolean> {
  const { premium } = await postJson<{ premium: boolean }>(
    "/api/checkout/restore",
    { email }
  );
  return premium === true;
}
