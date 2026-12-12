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
        {nav("/wall", "The wall")}
        {slug ? nav(`/r/${slug}`, "Mine") : nav("/make", "Make yours")}
      </nav>
    </header>
    <main className={wide ? "wide" : undefined}>{children}</main>
    <footer>
      <p>One resolution each. Choose well.</p>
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

export type WallRow = { slug: string; name: string; goal: string; price: string; hitCount: number; ending: string | null; isExample: boolean };

/** The price leads, because it is the part worth reading. */
export function Board({ rows }: { rows: WallRow[] }) {
  return <ul className="prices">{rows.map(r => <li key={r.slug}>
    <Link href={`/r/${r.slug}`}>
      <div><Given>{r.price}</Given></div>
      <span>{r.isExample ? "Example: to" : `${r.name}${r.ending === "buried" ? " quit trying to" : ", to"}`} {r.goal}</span>
      {!r.isExample && <strong>{r.hitCount} {r.hitCount === 1 ? "hit" : "hits"}</strong>}
    </Link>
  </li>)}</ul>;
}
