import { and, eq, lte, sql } from "drizzle-orm";
import { flags, pacts } from "../drizzle/schema";
import { bare } from "../shared/rules";
import { db } from "./db";
import { drawable, png, type Preview } from "./ogImage";

const SITE = "https://resolutionswithfriends.com";
const esc = (v: string) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

async function find(slug: string) {
  const [p] = await db().select().from(pacts).where(eq(pacts.slug, slug)).limit(1);
  // Taken-down and heavily reported pages get the plain site preview.
  if (!p || p.hidden) return null;
  const [f] = await db().select({ n: sql<number>`count(*)` }).from(flags).where(eq(flags.pactId, p.id));
  return (f?.n ?? 0) >= 3 ? null : p;
}
type Pact = NonNullable<Awaited<ReturnType<typeof find>>>;

async function preview(p: Pact): Promise<Preview | null> {
  const [num] = await db().select({ n: sql<number>`count(*)` }).from(pacts).where(and(eq(pacts.isExample, false), lte(pacts.id, p.id)));
  const buried = p.ending === "buried";
  const card: Preview = {
    top: p.isExample ? "An idea to steal" : `Resolution #${num.n} of 2027`,
    founder: p.founder,
    lead: buried ? `Here lies ${p.name}’s resolution` : p.isExample ? "I will" : `${p.name} will`,
    goal: bare(p.goal),
    middle: buried ? "" : "and is trading in",
    price: buried ? "" : bare(p.price),
  };
  // Scripts outside the built-in letters would come out blank, so fall back to the site picture.
  return drawable(card.lead, card.goal, card.price) ? card : null;
}

export async function previewImage(slug: string): Promise<Response | null> {
  const p = await find(slug);
  const card = p && await preview(p);
  if (!card) return null;
  return new Response(await png(card), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" } });
}

/** index.html with link-preview text and picture for one resolution, or null if unknown. */
export async function renderSharePage(slug: string, template: Response): Promise<Response | null> {
  const p = await find(slug);
  if (!p) return null;
  const card = await preview(p);
  const title = esc(p.ending === "buried" ? `Here lies ${p.name}’s resolution` : `${p.name}: ${p.goal}`);
  const description = esc(p.ending === "buried" ? p.epitaph || p.goal : `Trading in ${p.price}. Come cheer them on.`);
  // The query changes with the words, so chat apps fetch a fresh picture after an edit.
  const version = encodeURIComponent(`${p.founder ? "f" : ""}${p.ending ?? ""}${p.goal.length}-${p.price.length}-${p.price.slice(0, 8)}`);
  let html = (await template.text())
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*/g, (_, a) => a + title)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*/g, (_, a) => a + description)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => `${a}${SITE}/r/${p.slug}`);
  if (card) html = html.replace(/(<meta property="og:image" content=")[^"]*/, (_, a) => `${a}${SITE}/og/${p.slug}.png?v=${version}`);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
