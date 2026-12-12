# Resolutions With Friends

React + tRPC on a Cloudflare Worker, with a D1 (SQLite) database through Drizzle.

- `pnpm dev:worker`: build and run the whole app locally (run `npx wrangler d1 migrations apply resolutions --local` first).
- `pnpm dev`: front-end hot reload; proxies `/api` to a running Worker on port 8787.
- `pnpm check`: type check.
- `pnpm db:generate`: create a migration after editing `drizzle/schema.ts`.

## Before turning on payments
Set two secrets with `npx wrangler secret put`: `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
In Stripe, point a webhook at `https://resolutionswithfriends.com/api/stripe` for
`checkout.session.completed` and `checkout.session.async_payment_succeeded`.
Without both secrets, paid buttons are hidden and the store says it opens soon.

Local testing: `npx wrangler dev --var DEMO_PAYMENTS:1 --var SEASON_START:2026-12-01T00:00:00Z`.
Never set `DEMO_PAYMENTS` in production.

Deploys run through Cloudflare Workers Builds: build with `pnpm build`, then
`npx wrangler d1 migrations apply resolutions --remote && npx wrangler deploy`.

## Taking pages down

Add a secret named `ADMIN_KEY` (16 characters or more) in Cloudflare, then open `/admin#that-key`. Hiding a page removes it from the wall, the Markdown feed and link previews.
