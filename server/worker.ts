import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { calendarFile, wallMarkdown } from "./feeds";
import { isGuide, renderGuide } from "./guideMeta";
import { stripeWebhook } from "./payments";
import { appRouter } from "./routers";
import { previewImage, renderSharePage } from "./shareMeta";
import { poolImage, poolKey, renderPoolPage } from "./poolMeta";
import { suggest } from "./suggest";

const APEX = "resolutionswithfriends.com";
const REDIRECT_HOSTS = new Set([`www.${APEX}`, `pool.${APEX}`, "resolutionwithfriends.com", "www.resolutionwithfriends.com"]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (REDIRECT_HOSTS.has(url.hostname)) {
      return Response.redirect(`https://${APEX}${url.pathname}${url.search}`, 308);
    }
    if (url.pathname === "/api/health") return Response.json({ status: "ok" });
    if (url.pathname === "/api/suggest" && request.method === "GET") return suggest(url, env.AI);
    if (url.pathname.startsWith("/api/trpc/")) {
      return fetchRequestHandler({ endpoint: "/api/trpc", req: request, router: appRouter, createContext: () => ({ origin: url.origin, ip: request.headers.get("CF-Connecting-IP") ?? "local" }) });
    }
    if (url.pathname === "/api/stripe" && request.method === "POST") return stripeWebhook(request);
    if (url.pathname === "/wall.md") return wallMarkdown();
    const cal = url.pathname.match(/^\/cal\/([A-Za-z0-9_-]{6,20})\/(owner|witness)\.ics$/);
    if (cal) return calendarFile(cal[1], cal[2] as "owner" | "witness");
    const pog = url.pathname.match(/^\/og\/pool\/([a-z0-9]{4,12})\.png$/i);
    if (pog) return (await poolImage(pog[1]).catch(() => null)) ?? env.ASSETS.fetch(new URL("/og.png", url));
    const og = url.pathname.match(/^\/og\/([A-Za-z0-9_-]{4,32})\.png$/);
    if (og) return (await previewImage(og[1])) ?? env.ASSETS.fetch(new URL("/og.png", url));
    // Invite links are what gets texted, so they carry the same preview.
    const share = url.pathname.match(/^\/(?:r|join)\/([A-Za-z0-9_-]{4,32})\/?$/);
    if (share) {
      const page = await renderSharePage(share[1], await env.ASSETS.fetch(new URL("/", url)));
      if (page) return page;
    }
    const pk = request.method === "GET" && !url.pathname.includes(".") && !isGuide(url.pathname) ? poolKey(url.pathname) : null;
    if (pk) {
      const page = await renderPoolPage(pk, await env.ASSETS.fetch(new URL("/", url)));
      if (page) return page;
    }
    if (isGuide(url.pathname)) return renderGuide(url.pathname, await env.ASSETS.fetch(new URL("/", url)));
    const asset = await env.ASSETS.fetch(request);
    // The not-found page keeps a real 404 status for crawlers.
    return url.pathname === "/404" ? new Response(asset.body, { status: 404, headers: asset.headers }) : asset;
  },
} satisfies ExportedHandler<Cloudflare.Env>;
