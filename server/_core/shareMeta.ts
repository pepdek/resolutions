import fs from "node:fs/promises";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { getResolutionBySlug } from "../db";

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

export async function serveResolutionSharePage(req: Request, res: Response, next: NextFunction) {
  const slug = req.params.slug;
  if (!slug) return next();

  const resolution = await getResolutionBySlug(slug);
  if (!resolution) return next();

  const title = `${resolution.creatorName}'s resolution: ${resolution.title} | Resolutions With Friends`;
  const description = `${resolution.minimumBehavior} · ${resolution.frequency}. Leave ${resolution.creatorName} a note for the road.`;
  const canonicalUrl = `https://resolutionswithfriends.com/r/${encodeURIComponent(resolution.slug)}`;
  const templatePath = process.env.NODE_ENV === "development"
    ? path.resolve(import.meta.dirname, "../..", "client", "index.html")
    : path.resolve(import.meta.dirname, "public", "index.html");

  try {
    let html = await fs.readFile(templatePath, "utf-8");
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
    if (process.env.NODE_ENV === "development" && !html.includes("/@vite/client")) {
      html = html.replace(
        "</head>",
        '<script type="module">import { injectIntoGlobalHook } from "/@react-refresh"; injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => (type) => type;</script><script type="module" src="/@vite/client"></script></head>',
      );
    }
    res.status(200).type("html").send(html);
  } catch (error) {
    next(error);
  }
}
