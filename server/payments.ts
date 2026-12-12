import { env } from "cloudflare:workers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { PRODUCTS } from "../shared/rules";
import { fulfil, grant, type Grant } from "./db";

export const paymentsMode = () =>
  env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET ? "stripe" : env.DEMO_PAYMENTS === "1" ? "demo" : "off";

/** Returns a Stripe Checkout URL, or null when the item was granted on the spot (demo). */
export async function checkout(g: Grant, origin: string, slug: string): Promise<string | null> {
  if (paymentsMode() === "demo") { await grant(g); return null; }
  const product = PRODUCTS[g.sku];
  const body = new URLSearchParams({
    mode: "payment",
    success_url: `${origin}/r/${slug}?paid=1`,
    cancel_url: `${origin}/r/${slug}`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(product.cents),
    "line_items[0][price_data][product_data][name]": product.label,
    "metadata[grant]": JSON.stringify(g),
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    body,
  });
  const json = (await res.json()) as { url?: string; error?: { message: string } };
  if (!res.ok || !json.url) throw new Error(json.error?.message ?? "Checkout could not be started.");
  return json.url;
}

export async function stripeWebhook(request: Request): Promise<Response> {
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 404 });
  const raw = await request.text();
  const header = request.headers.get("stripe-signature") ?? "";
  const parts = header.split(",").map(p => p.split("="));
  const t = parts.find(p => p[0] === "t")?.[1] ?? "";
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex"));
  const valid = parts.some(([k, v]) => k === "v1" && v?.length === expected.length && timingSafeEqual(Buffer.from(v), expected));
  if (!valid || Math.abs(Date.now() / 1000 - Number(t)) > 300) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(raw) as { type: string; data: { object: { id: string; payment_status: string; metadata?: { grant?: string } } } };
  const session = event.data.object;
  if (event.type.startsWith("checkout.session.") && session.payment_status === "paid" && session.metadata?.grant) {
    await fulfil(session.id, JSON.parse(session.metadata.grant) as Grant);
  }
  return Response.json({ received: true });
}
