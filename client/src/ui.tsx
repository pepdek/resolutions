import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { mine } from "./lib/me";

/** The one highlight on the site: what you give up gets crossed out by hand. */
export const Given = ({ children }: { children: ReactNode }) => <del className="given">{children}</del>;

export function Page({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  const slug = mine();
  const here = location.pathname;
  const nav = (to: string, label: string) => <Link href={to} aria-current={here === to ? "page" : undefined}>{label}</Link>;
  document.title = title;
  return <>
    <header>
      <Link href="/" className="brand">Resolutions With Friends</Link>
      <nav>
        {nav("/wall", "Wall")}
        {nav("/store", "Store")}
        {slug ? nav("/week", "This week") : here !== "/" && nav("/make", "Make yours")}
      </nav>
    </header>
    <main className={wide ? "wide" : undefined}>{children}</main>
    <footer>
      <p>One resolution each. Good friends included.</p>
      <p><Link href="/how-it-works">How it works</Link> <Link href="/ideas">Trade ideas</Link> <Link href="/quitters-day">Quitter’s Day</Link> <Link href="/code">Enter a code</Link> <Link href="/changelog">Changelog</Link></p>
      <p><Link href="/agent">For your agent</Link> <Link href="/privacy">Privacy</Link> <Link href="/terms">Terms and refunds</Link></p>
    </footer>
  </>;
}

export function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return <>
    <button type="button" className={primary ? "primary" : undefined} onClick={async () => {
      try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("failed"); }
    }}>{state === "done" ? "Copied" : label}</button>
    {state === "failed" && <input readOnly value={text} aria-label={label} onFocus={e => e.target.select()} />}
  </>;
}

export const Problem = ({ error }: { error?: { message: string } | null }) =>
  error ? <p className="problem" role="alert">{error.message}</p> : null;

export type WallRow = { slug: string; name: string; goal: string; price: string; hitCount: number; ending: string | null; isExample: boolean; founder?: boolean; pinned?: number };

/** A two-column ledger: what they will do, what it costs them. */
export function Board({ rows }: { rows: WallRow[] }) {
  return <div className="ledger">
    <p className="ledger-head" aria-hidden="true"><span>I will</span><span>Trading in</span></p>
    <ul>{rows.map(r => <li key={r.slug}>
      <Link href={`/r/${r.slug}`}>
        <span className="will">{r.goal}
          {!r.isExample && <small>{r.pinned ? <><mark className="gold">Paid pin</mark> </> : null}{`${r.name}${r.ending === "buried" ? ", buried" : ""}${r.hitCount ? `, ${r.hitCount} ${r.hitCount === 1 ? "hit" : "hits"}` : ""}`}</small>}
        </span>
        <span className="gives"><span className="sr">Trading in </span>{r.price}</span>
      </Link>
    </li>)}</ul>
  </div>;
}
