import { useEffect, type ReactNode } from "react";
import { Link } from "wouter";
import "@fontsource/young-serif/latin-400.css";
import "@fontsource/cinzel/latin-400.css";
import "@fontsource/cinzel/latin-700.css";
import "@fontsource/figtree/latin-400.css";
import "@fontsource/figtree/latin-700.css";
import "./qdp.css";

export function Shell({ children, title, cta = true }: { children: ReactNode; title?: string; cta?: boolean }) {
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
        <p className="q-foot-line">The gravedigger is already digging. Don't give him the satisfaction.</p>
        <p>Made in Tacoma by Pep. Bets are for bragging rights. No money changes hands between friends.</p>
        <p><Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link></p>
      </div>
    </div>
  );
}

// Small hand-drawn headstone used as the logo.
function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="q-mark-ico">
      <path d="M5.2 21.3 L5 9.6 C5.3 3.4 18.6 3.2 18.9 9.8 L19.1 21.1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M2.5 21.4 Q12 20.6 21.6 21.5" fill="none" stroke="#13756d" strokeWidth="2" strokeLinecap="round" />
      <path d="M9.4 11.2 h5.3 M12 8.6 v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ children, onClick, kind = "main", disabled, type = "button" }: {
  children: ReactNode; onClick?: () => void; kind?: "main" | "plain" | "danger"; disabled?: boolean; type?: "button" | "submit";
}) {
  return <button type={type} className={`q-btn q-${kind}`} onClick={onClick} disabled={disabled}>{children}</button>;
}
