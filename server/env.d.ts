declare namespace Cloudflare {
  interface Env {
    ASSETS: Fetcher;
    DB: D1Database;
    /** Cloudflare Workers AI, for "write one for me" on the start page. */
    AI?: { run(model: string, input: unknown): Promise<unknown> };
    /** Both secrets unset means paid items are off. */
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    /** "1" grants paid items without charging. Local testing only. */
    DEMO_PAYMENTS?: string;
    /** ISO date to shift the season for testing. */
    SEASON_START?: string;
    /** Opens /admin, where pages can be taken down. At least 16 characters. */
    ADMIN_KEY?: string;
    /** "1" lets a friend pay Cheers to wrap a note. Off until the free loop works. */
    NOTE_WRAPS?: string;
  }
}
