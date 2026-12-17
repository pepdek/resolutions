import { useState } from "react";
import { useLocation } from "wouter";
import { api, cleanX, store, tokenKey } from "./api";
import { Calendar, Face, type Bet } from "./Calendar";
import { Button, Shell } from "./Shell";
import { nw } from "./text";

// The 30 resolutions people make every year, plus a few they shouldn't need to.
const TOP: Record<string, string[]> = {
  Classic: ["Run every day", "Gym 4x a week", "10,000 steps a day", "Cook dinner at home", "Sleep 8 hours", "Read 10 pages a night", "Dry January"],
  Unhinged: ["Don't text my ex", "Stop buying what TikTok tells me to", "Delete Instagram", "No more replying \"lol\"", "Stop arguing with strangers online", "No DoorDash", "Make my bed. Every day.", "Never say \"circle back\""],
  Business: ["Post on X every day", "Ship a side project a month", "Inbox zero every Friday", "Cold email 5 people a day", "No meetings before 10am", "Launch before it's ready", "Hit $1k MRR"],
  Personal: ["Call my mom every week", "Phone out of the bedroom", "Journal every morning", "Learn Spanish. Actually.", "Date night every week", "Save $500 a month", "Floss. Every night."],
};

const PREVIEW_START = "2027-01-01";
const PLACEHOLDER: Bet[] = [{ name: null, d: "2027-01-04" }, { name: null, d: "2027-01-08" }, { name: null, d: "2027-01-08" }, { name: null, d: "2027-01-08" }, { name: null, d: "2027-01-19" }];

const AI_CATS = [["personal", "Personal"], ["social", "Social"], ["business", "Business"], ["health", "Health"], ["money", "Money"]] as const;

function WriteForMe({ onPick, current }: { onPick: (s: string) => void; current: string }) {
  const [tone, setTone] = useState<"basic" | "unhinged">("unhinged");
  const [cat, setCat] = useState<string | null>(null);
  const [ideas, setIdeas] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function go(c: string, t = tone) {
    setCat(c); setBusy(true);
    try {
      const r = await fetch(`/api/suggest?cat=${c}&tone=${t}`).then(x => x.json()) as { ideas?: string[] };
      setIdeas(r.ideas ?? []);
    } catch { setIdeas([]); }
    setBusy(false);
  }
  return (
    <div className="q-ai">
      <div className="q-ai-head">
        <b>Stuck? Have AI write one.</b>
        <div className="q-seg small" role="radiogroup" aria-label="Tone">
          {(["basic", "unhinged"] as const).map(t => (
            <button key={t} type="button" role="radio" aria-checked={tone === t} className={tone === t ? "on" : ""}
              onClick={() => { setTone(t); if (cat) void go(cat, t); }}>{t === "basic" ? "Basic" : "Unhinged"}</button>
          ))}
        </div>
      </div>
      <div className="q-chips">
        {AI_CATS.map(([k, l]) => <button key={k} type="button" className={`q-chip ${cat === k ? "on" : ""}`} aria-pressed={cat === k} onClick={() => go(k)}>{l}</button>)}
      </div>
      {(busy || ideas.length > 0) && (
        <div className="q-ai-out" aria-live="polite">
          {busy ? <p className="q-dim">Writing…</p> : (
            <>
              {ideas.map(i => <button key={i} type="button" className={`q-idea ${current === i ? "on" : ""}`} onClick={() => onPick(i)}>{i}</button>)}
              <button type="button" className="q-again" onClick={() => cat && go(cat)}>Give me 3 more</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Start() {
  const [, go] = useLocation();
  const [name, setName] = useState(store.get("qdp:name") ?? "");
  const [x, setX] = useState(store.get("qdp:x") ?? "");
  const [res, setRes] = useState("");
  const [tab, setTab] = useState<keyof typeof TOP>("Classic");
  const beforeSeason = new Date() < new Date("2027-01-01T00:00:00");
  const [now, setNow] = useState(!beforeSeason);
  const [onWall, setOnWall] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const handle = cleanX(x);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || res.trim().length < 3) { setErr("Add your first name and your resolution."); return; }
    if (x.trim() && !handle) { setErr("That X handle doesn't look right. Leave it blank or use letters, numbers and _."); return; }
    setBusy(true); setErr("");
    try {
      const r = await api.create(name.trim(), res.trim(), now, onWall, x);
      store.set(tokenKey(r.slug), r.token); store.set("qdp:name", name.trim()); store.set("qdp:x", handle ?? "");
      go(`/p/${r.slug}?k=${r.token}&new=1`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <Shell title="Start your pool · Resolutions With Friends" cta={false}>
      <div className="q-start">
        <form className="q-form" onSubmit={submit}>
          <h1 className="q-h1 med">What's your resolution?</h1>
          <p className="q-dim q-mt0">{nw("Pick something you'll actually have to fight for. Your friends will pick the day you lose.")}</p>

          <div className="q-picks">
            <div className="q-tabs" role="tablist" aria-label="Popular resolutions">
              {Object.keys(TOP).map(k => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} className={`q-tab ${tab === k ? "on" : ""}`} onClick={() => setTab(k as keyof typeof TOP)}>{k}</button>
              ))}
            </div>
            <div className="q-chips">
              {TOP[tab].map(i => <button type="button" key={i} className={`q-chip ${res === i ? "on" : ""}`} aria-pressed={res === i} onClick={() => setRes(i)}>{i}</button>)}
            </div>
            <WriteForMe onPick={setRes} current={res} />
          </div>

          <label>Your resolution
            <input value={res} maxLength={90} onChange={e => setRes(e.target.value)} placeholder="Or write your own" />
          </label>
          <div className="q-two">
            <label>First name
              <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Pep" autoComplete="given-name" />
            </label>
            <label><span>X handle <span className="q-opt">optional</span></span>
              <input value={x} maxLength={40} onChange={e => setX(e.target.value)} placeholder="@yourname" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </label>
          </div>
          <p className="q-fine q-mt0">Your X photo goes on your pool so friends know it's you. We don't log in to X or post anything.</p>

          {beforeSeason && (
            <div className="q-seg" role="radiogroup" aria-label="Start the clock">
              <span>Clock starts</span>
              <button type="button" role="radio" aria-checked={!now} className={!now ? "on" : ""} onClick={() => setNow(false)}>Jan 1</button>
              <button type="button" role="radio" aria-checked={now} className={now ? "on" : ""} onClick={() => setNow(true)}>Today</button>
            </div>
          )}
          <label className="q-check"><input type="checkbox" checked={onWall} onChange={e => setOnWall(e.target.checked)} />
            Show it on the public leaderboard</label>
          {err && <p className="q-err">{err}</p>}
          <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create my pool and get the link"}</Button>
          <p className="q-fine">Free. No account. Takes about 20 seconds.</p>
        </form>

        <aside className="q-preview" aria-label="Preview of your pool">
          <p className="q-eyebrow">Your friends will see</p>
          <div className="q-preview-card">
            <div className="q-preview-who">
              <Face name={name.trim() || "You"} x={handle} size={40} />
              <div><b>{name.trim() || "You"}</b>{handle && <span className="q-dim"> @{handle}</span>}</div>
            </div>
            <p className="q-preview-res">{res.trim() || "Your resolution"}</p>
            <p className="q-preview-q">When will {name.trim() || "you"} quit?</p>
            <Calendar start={PREVIEW_START} ends="2027-02-15" today={PREVIEW_START} bets={PLACEHOLDER} />
            <p className="q-fine">{nw("Your friends' picks land here, with their faces.")}</p>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
