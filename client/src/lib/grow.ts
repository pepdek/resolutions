/** Where a visitor came from, kept until they make their own page. */
const get = (k: string) => { try { return localStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/** A ?g=team link tags the visit, so launch groups can be compared. */
export function keepSourceTag() {
  const g = new URLSearchParams(location.search).get("g")?.toLowerCase();
  if (g && /^[a-z0-9-]{1,20}$/.test(g)) set("rwf.source", g);
}
export const sourceTag = () => get("rwf.source");

export type From = { slug: string; name: string };
export const rememberFrom = (f: From) => set("rwf.from", JSON.stringify(f));
export function cameFrom(): From | undefined {
  try { const f = JSON.parse(get("rwf.from") ?? "null") as From | null; return f?.slug && f.name ? f : undefined; } catch { return undefined; }
}
