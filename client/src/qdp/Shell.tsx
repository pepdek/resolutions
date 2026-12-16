import { useEffect, type ReactNode } from "react";
import { Link } from "wouter";
import "@fontsource/pirata-one/latin-400.css";
import "@fontsource/archivo-black/latin-400.css";
import "./qdp.css";

export function Shell({ children, title }: { children: ReactNode; title?: string }) {
  useEffect(() => {
    document.documentElement.classList.add("qdp-html");
    if (title) document.title = title;
    return () => document.documentElement.classList.remove("qdp-html");
  }, [title]);
  return (
    <div className="qdp">
      <div className="q-top">
        <Link href="/" className="q-mark">Resolutions With Friends</Link>
        <Link href="/start" className="q-toplink">Start a pool</Link>
      </div>
      <div className="q-page">{children}</div>
      <div className="q-foot">
        <p className="q-mark small">Resolutions With Friends</p>
        <p>Killing resolutions since 2027. No money changes hands between friends. Bets are for glory and spite only.</p>
        <p><Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></p>
      </div>
    </div>
  );
}

export function Button({ children, onClick, kind = "main", disabled, type = "button" }: {
  children: ReactNode; onClick?: () => void; kind?: "main" | "ghost" | "danger"; disabled?: boolean; type?: "button" | "submit";
}) {
  return <button type={type} className={`q-btn q-${kind}`} onClick={onClick} disabled={disabled}>{children}</button>;
}
