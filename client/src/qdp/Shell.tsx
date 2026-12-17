import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { track } from "./api";
import { nw } from "./text";
import "@fontsource/young-serif/latin-400.css";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/figtree/latin-400.css";
import "@fontsource/figtree/latin-700.css";
import "./qdp.css";

export function Shell({ children, title, cta = true }: { children: ReactNode; title?: string; cta?: boolean }) {
  const [path] = useLocation();
  useEffect(() => { track(path); }, [path]);
  useEffect(() => {
    document.documentElement.classList.add("qdp-html");
    if (title) document.title = title;
    return () => document.documentElement.classList.remove("qdp-html");
  }, [title]);
  return (
    <div className="qdp">
      <div className="q-top">
        <Link href="/" className="q-mark"><Mark />Resolutions With Friends</Link>
        {cta && <Link href="/start" className="q-toplink">Start your pool</Link>}
      </div>
      <div className="q-page">{children}</div>
      <div className="q-foot">
        <p className="q-foot-line">{nw("Your friends think you'll quit. Make it awkward for them.")}</p>
        <p>Made in Tacoma by Pep. Bets are for bragging rights. No money changes hands between friends.</p>
        <p><Link href="/open">Open numbers</Link> · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></p>
      </div>
    </div>
  );
}

// Small calendar page with one circled date, used as the logo.
function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="q-mark-ico">
      <rect x="3" y="4.5" width="18" height="16" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 9h18M8 2.5v4M16 2.5v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="15.5" cy="15" r="2.6" fill="#13756d" />
    </svg>
  );
}

export function Button({ children, onClick, kind = "main", disabled, type = "button" }: {
  children: ReactNode; onClick?: () => void; kind?: "main" | "plain" | "danger"; disabled?: boolean; type?: "button" | "submit";
}) {
  return <button type={type} className={`q-btn q-${kind}`} onClick={onClick} disabled={disabled}>{children}</button>;
}
