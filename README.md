# Resolutions With Friends

React + tRPC on a Cloudflare Worker, with a D1 (SQLite) database through Drizzle.

- `pnpm dev:worker`: build and run the whole app locally (run `npx wrangler d1 migrations apply resolutions --local` first).
- `pnpm dev`: front-end hot reload; proxies `/api` to a running Worker on port 8787.
- `pnpm check`: type check.
- `pnpm db:generate`: create a migration after editing `drizzle/schema.ts`.

Deploys run through Cloudflare Workers Builds: build with `pnpm build`, then
`npx wrangler d1 migrations apply resolutions --remote && npx wrangler deploy`.
