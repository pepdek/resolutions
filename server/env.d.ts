declare namespace Cloudflare {
  interface Env {
    ASSETS: Fetcher;
    DB: D1Database;
    /** Both secrets unset means paid items are off. */
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    /** "1" grants paid items without charging. Local testing only. */
    DEMO_PAYMENTS?: string;
    /** ISO date to shift the season for testing. */
    SEASON_START?: string;
  }
}
