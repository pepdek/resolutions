import { getResolutionBySlug } from "./db";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function replaceMeta(html: string, selector: string | RegExp, value: string) {
  return html.replace(selector, value);
}

/** Returns index.html with share-preview tags for one resolution, or null if the slug is unknown. */
export async function renderSharePage(slug: string, template: Response): Promise<Response | null> {
  const resolution = await getResolutionBySlug(slug);
  if (!resolution) return null;

  const title = `${resolution.creatorName}'s resolution: ${resolution.title} | Resolutions With Friends`;
  const description = `${resolution.minimumBehavior} · ${resolution.frequency}. Leave ${resolution.creatorName} a note for the road.`;
  const canonicalUrl = `https://resolutionswithfriends.com/r/${encodeURIComponent(resolution.slug)}`;

  let html = await template.text();
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  html = replaceMeta(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${safeDescription}" />`);
  html = replaceMeta(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonicalUrl}" />`);
  html = replaceMeta(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${safeTitle}" />`);
  html = replaceMeta(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${safeDescription}" />`);
  html = replaceMeta(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonicalUrl}" />`);
  html = replaceMeta(html, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${safeTitle}" />`);
  html = replaceMeta(html, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${safeDescription}" />`);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
