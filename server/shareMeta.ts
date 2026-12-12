import { eq } from "drizzle-orm";
import { pacts } from "../drizzle/schema";
import { db } from "./db";

const esc = (v: string) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** index.html with link-preview text for one resolution, or null if unknown. */
export async function renderSharePage(slug: string, template: Response): Promise<Response | null> {
  const [p] = await db().select().from(pacts).where(eq(pacts.slug, slug)).limit(1);
  if (!p) return null;
  const title = esc(p.ending === "buried" ? `Here lies ${p.name}’s resolution` : `${p.name}: ${p.goal}`);
  const description = esc(p.ending === "buried" ? p.epitaph || p.goal : `Trading in ${p.price}. Come cheer them on.`);
  const html = (await template.text())
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*/g, (_, a) => a + title)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*/g, (_, a) => a + description)
    .replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => `${a}https://resolutionswithfriends.com/r/${p.slug}`);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
