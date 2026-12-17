import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Pool } from "./api";
import { betText, cardBlob, copy, poolUrl, shareText, storyBlob } from "./share";

// A share sheet like the one on your phone: the apps people already use, in the order they use them.
type Props = { p: Pool; bet?: string | null; onClose: () => void };

const enc = encodeURIComponent;

function save(blob: Blob, name: string) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  a.click();
}

async function shareFile(blob: Blob, name: string, text: string): Promise<boolean> {
  const file = new File([blob], name, { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return true; }
  } catch { return true; }
  return false;
}

export function ShareSheet({ p, bet, onClose }: Props) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const url = poolUrl(p);
  const text = bet !== undefined ? betText(p, bet) : shareText(p);
  const full = `${text} ${url}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("button, a")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function story() {
    setBusy("story");
    const blob = await storyBlob(p, bet);
    await copy(url);
    if (!(await shareFile(blob, `story-${p.slug}.png`, url))) save(blob, `story-${p.slug}.png`);
    setNote("Story image ready and your link is copied. In Instagram or TikTok, add a link sticker and paste.");
    setBusy(null);
  }
  async function image() {
    setBusy("image");
    const blob = await cardBlob(p, bet);
    if (!(await shareFile(blob, `pool-${p.slug}.png`, full))) { save(blob, `pool-${p.slug}.png`); await copy(full); setNote("Image saved and caption copied."); }
    setBusy(null);
  }
  async function more() {
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch { return; }
    await copy(full); setNote("Copied. Paste it anywhere.");
  }

  const apps: { key: string; label: string; icon: ReactNode; href?: string; onClick?: () => void }[] = [
    { key: "sms", label: "Messages", href: `sms:?&body=${enc(full)}`, icon: <Bubble fill="#34a853" /> },
    { key: "wa", label: "WhatsApp", href: `https://wa.me/?text=${enc(full)}`, icon: <Bubble fill="#1fa855" phone /> },
    { key: "x", label: "X", href: `https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`, icon: <Letter ch="X" bg="#1d1b18" /> },
    { key: "story", label: "Story", onClick: story, icon: <StoryIcon /> },
    { key: "copy", label: "Copy link", onClick: () => copy(url).then(() => setNote("Link copied.")), icon: <LinkIcon /> },
    { key: "more", label: "More", onClick: more, icon: <Dots /> },
  ];

  return (
    <div className="q-sheet-back" onClick={onClose}>
      <div className="q-sheet" role="dialog" aria-modal="true" aria-label="Share" ref={ref} onClick={e => e.stopPropagation()}>
        <div className="q-sheet-grab" aria-hidden="true" />
        <div className="q-sheet-preview">
          <p className="q-sheet-title">{bet !== undefined ? "Share your pick" : "Share your pool"}</p>
          <p className="q-sheet-text">{text}</p>
          <p className="q-sheet-url">{url.replace(/^https?:\/\//, "")}</p>
        </div>
        <div className="q-sheet-apps">
          {apps.map(a => a.href
            ? <a key={a.key} href={a.href} target={a.key === "sms" ? undefined : "_blank"} rel="noopener" className="q-app">{a.icon}<span>{a.label}</span></a>
            : <button key={a.key} type="button" className="q-app" onClick={a.onClick} disabled={busy === a.key}>{a.icon}<span>{busy === a.key ? "Making…" : a.label}</span></button>)}
        </div>
        <button type="button" className="q-sheet-row" onClick={image} disabled={busy === "image"}>{busy === "image" ? "Making image…" : "Save image of the calendar"}</button>
        {note && <p className="q-note" role="status">{note}</p>}
        <button type="button" className="q-sheet-close" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

function Bubble({ fill, phone }: { fill: string; phone?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill={fill} />
      <path d="M24 12c-7.7 0-14 5.2-14 11.6 0 3.6 2 6.8 5.1 8.9L14 37l6-2.7c1.3.3 2.6.4 4 .4 7.7 0 14-5.2 14-11.6S31.7 12 24 12z" fill="#fff" />
      {phone && <path d="M20 20.5c.5 2.8 3.3 5.9 6.5 7l1.6-1.6 2.6 1.2-.6 2.3c-5.6.5-11.4-5.4-11.3-11l2.3-.6 1.2 2.6z" fill={fill} />}
    </svg>
  );
}
function Letter({ ch, bg }: { ch: string; bg: string }) {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill={bg} /><text x="24" y="32" textAnchor="middle" fontFamily="Figtree, sans-serif" fontWeight="700" fontSize="22" fill="#fff">{ch}</text></svg>;
}
function StoryIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#f5a623" /><stop offset=".5" stopColor="#e1306c" /><stop offset="1" stopColor="#7b3fe4" /></linearGradient></defs>
      <rect width="48" height="48" rx="12" fill="url(#sg)" /><rect x="15" y="10" width="18" height="28" rx="4" fill="none" stroke="#fff" strokeWidth="2.6" /><circle cx="24" cy="24" r="4.5" fill="none" stroke="#fff" strokeWidth="2.4" />
    </svg>
  );
}
function LinkIcon() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#e6e1d6" /><path d="M21 27l6-6M19.5 23.5l-3 3a4.2 4.2 0 006 6l3-3M28.5 24.5l3-3a4.2 4.2 0 00-6-6l-3 3" fill="none" stroke="#1d1b18" strokeWidth="2.6" strokeLinecap="round" /></svg>;
}
function Dots() {
  return <svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#e6e1d6" /><circle cx="15" cy="24" r="3" fill="#1d1b18" /><circle cx="24" cy="24" r="3" fill="#1d1b18" /><circle cx="33" cy="24" r="3" fill="#1d1b18" /></svg>;
}
