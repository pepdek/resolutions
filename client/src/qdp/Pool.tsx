import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { api, betKey, BUY_URL, FINISH, QUITTERS_DAY, store, tokenKey, type Pool as P } from "./api";
import { addDays, diff, fmt, maxDate } from "./dates";
import { copy, downloadIcs, headline, poolUrl, shareCard, shareLink } from "./share";
import { Button, Shell } from "./Shell";

const ALIVE_LINES = [
  "Noted. The doubters are sweating.",
  "Pulse confirmed. Somebody just lost a little hope.",
  "Still breathing. Disappointing for some.",
  "Another day not dead. Weird flex. We'll allow it.",
  "Logged. Your friends have been notified emotionally.",
];

export default function Pool() {
  const { slug = "" } = useParams<{ slug: string }>();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [pool, setPool] = useState<P | null | undefined>(undefined);
  const [err, setErr] = useState("");
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const k = q.get("k");
    if (k) store.set(tokenKey(slug), k);
    if (q.get("new")) setIsNew(true);
    if (k || q.get("new")) history.replaceState(null, "", `/p/${slug}`);
    setToken(k ?? store.get(tokenKey(slug)));
  }, [slug]);

  const load = useCallback(async () => {
    try { setPool(await api.get(slug, token)); } catch (e) { setErr((e as Error).message); setPool(null); }
  }, [slug, token]);
  useEffect(() => { if (token !== undefined) void load(); }, [load, token]);

  if (pool === undefined) return <Shell><p className="q-dim">Checking for a pulse…</p></Shell>;
  if (!pool) return <Shell><h1 className="q-h1 med">No pool here.</h1><p>{err || "Maybe it never existed. Maybe that's for the best."}</p><Link href="/start" className="q-btn q-main">Start your own</Link></Shell>;

  const title = `"${pool.resolution}" · ${pool.name}'s death pool`;
  return (
    <Shell title={title}>
      {pool.status === "dead" ? <Tombstone p={pool} /> :
        pool.status === "survived" ? <Survived p={pool} /> :
          pool.is_owner && token ? <Owner p={pool} token={token} setPool={setPool} isNew={isNew} /> :
            <Friend p={pool} setPool={setPool} />}
    </Shell>
  );
}

function useFlash(): [string, (s: string) => void] {
  const [m, setM] = useState("");
  const show = useCallback((s: string) => { setM(s); window.setTimeout(() => setM(""), 3200); }, []);
  return [m, show];
}

function Odds({ p }: { p: P }) {
  const doubters = p.bets - p.believers;
  const max = Math.max(1, ...p.hist.map(h => h.n), p.believers);
  return (
    <div className="q-card">
      <p className="q-kicker">The odds</p>
      <p className="q-big-line">{headline(p)}</p>
      <p className="q-dim">{p.bets} {p.bets === 1 ? "bet" : "bets"} · {doubters} against · {p.believers} {p.believers === 1 ? "believer" : "believers"}
        {p.earliest ? ` · earliest grave: ${fmt(p.earliest)}` : ""}</p>
      {p.bets > 0 && (
        <div className="q-bars" aria-label="Bets by date">
          {p.hist.map(h => (
            <div className="q-bar" key={h.d}>
              <span className="q-bar-label">{fmt(h.d)}{h.d === QUITTERS_DAY ? " ☠" : ""}</span>
              <span className="q-bar-fill" style={{ width: `${(h.n / max) * 100}%` }} />
              <span className="q-bar-n">{h.n}</span>
            </div>
          ))}
          {p.believers > 0 && (
            <div className="q-bar believe">
              <span className="q-bar-label">Never</span>
              <span className="q-bar-fill" style={{ width: `${(p.believers / max) * 100}%` }} />
              <span className="q-bar-n">{p.believers}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Owner({ p, token, setPool, isNew }: { p: P; token: string; setPool: (p: P) => void; isNew: boolean }) {
  const [flash, show] = useFlash();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const started = p.today >= p.start;
  const missed = p.last ? diff(p.today, p.last) : started ? diff(p.today, p.start) + 1 : 0;

  async function checkIn() {
    setBusy(true);
    try { setPool(await api.checkIn(p.slug, token)); show(ALIVE_LINES[Math.floor(Math.random() * ALIVE_LINES.length)]); }
    catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function quit() {
    if (!confirm("Quit? This kills it for good. Whoever bet closest to today wins.")) return;
    setPool(await api.quit(p.slug, token));
  }
  const tryReveal = useCallback(async (quiet = false) => {
    const r = await api.reveal(p.slug, token);
    if (r.revealed) { setPaying(false); setPool(await api.get(p.slug, token) as P); show("Unsealed. Brace yourself."); }
    else if (!quiet) show(r.error === "payments_not_configured" ? "Payments aren't switched on yet. Try again soon." : "No payment found yet. Give it a few seconds.");
  }, [p.slug, token, setPool, show]);
  useEffect(() => {
    if (!paying) return;
    const onFocus = () => { void tryReveal(true); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [paying, tryReveal]);

  let warning = "";
  if (started && !p.checked_today) {
    if (missed >= 2) warning = "You missed yesterday. Miss today and you're dead. We're done reminding you. Your friends aren't done betting.";
    else if (p.last) warning = "You haven't checked in today. Somebody out there is refreshing this page, hoping.";
  }

  return (
    <div className="q-stack">
      {isNew && (
        <div className="q-card q-hot">
          <p className="q-kicker">It's official. You can't take it back.</p>
          <p className="q-big-line">Now send it to the people who doubt you most.</p>
          <div className="q-row">
            <Button onClick={() => shareLink(p).then(r => show(r === "copied" ? "Link copied. Go ruin a group chat." : "Sent."))}>Send the betting link</Button>
          </div>
        </div>
      )}

      <div>
        <p className="q-kicker">{p.name} will</p>
        <h1 className="q-h1 res">“{p.resolution}”</h1>
      </div>

      <div className="q-card q-pulse">
        {!started ? (
          <>
            <p className="q-kicker">The clock starts {fmt(p.start)}</p>
            <p className="q-big-line">Betting is open. Dying isn't. Yet.</p>
            <p className="q-dim">Use the next {diff(p.start, p.today)} days to collect as many doubters as you can.</p>
          </>
        ) : (
          <>
            <div className="q-streak"><span className="q-streak-n">{p.streak}</span><span>day streak 🔥<br /><span className="q-dim">{p.days_alive} {p.days_alive === 1 ? "day" : "days"} alive total</span></span></div>
            {warning && <p className="q-warn">{warning}</p>}
            {p.checked_today
              ? <p className="q-big-line">Alive today. Come back tomorrow.</p>
              : <Button onClick={checkIn} disabled={busy}>{busy ? "Checking pulse…" : "I'm still alive"}</Button>}
            {p.nudges > 0 && <p className="q-dim">{p.nudges} “don't you dare”s from friends.</p>}
          </>
        )}
        {flash && <p className="q-flash" role="status">{flash}</p>}
      </div>

      <Odds p={p} />

      <div className="q-row">
        <Button onClick={() => shareCard(p).then(r => show(r === "downloaded" ? "Card saved, caption copied." : "Shared."))}>Share my odds</Button>
        <Button kind="ghost" onClick={() => shareLink(p).then(r => r === "copied" && show("Link copied."))}>Copy betting link</Button>
      </div>

      <div className="q-card">
        <p className="q-kicker">Sealed bets</p>
        {p.revealed ? (
          <>
            <p className="q-big-line">The names. You asked for this.</p>
            <ul className="q-names">
              {(p.guesses ?? []).map((g, i) => <li key={i}><b>{g.name}</b><span>{g.d ? `dead by ${fmt(g.d)}` : "believes in you"}</span></li>)}
              {!p.guesses?.length && <li className="q-dim">No bets yet. New ones show up here as they come in.</li>}
            </ul>
          </>
        ) : (
          <>
            <p className="q-big-line">$5. Find out who buried you early.</p>
            <p className="q-dim">Unseals every name, including bets placed later. One time.</p>
            <div className="q-row">
              <a className="q-btn q-main" href={`${BUY_URL}?client_reference_id=${p.slug}`} target="_blank" rel="noopener" onClick={() => setPaying(true)}>Unseal the names · $5</a>
              {paying && <Button kind="ghost" onClick={() => tryReveal()}>I paid. Unseal.</Button>}
            </div>
          </>
        )}
      </div>

      <div className="q-card">
        <p className="q-kicker">Don't rely on willpower. It's already lying to you.</p>
        <p>We'll remind you at the same time you checked in last. If you showed up at 8:12pm yesterday, you're free at 8:12pm today.</p>
        <Button kind="ghost" onClick={() => downloadIcs(p)}>Add daily reminder to calendar</Button>
      </div>

      <div className="q-card q-quiet">
        <p className="q-kicker">Your secret owner link</p>
        <p className="q-dim">Only key to this pool. Save it somewhere you'll find on day 30. Don't send it to anyone.</p>
        <Button kind="ghost" onClick={() => copy(`${poolUrl(p.slug)}?k=${token}`).then(() => show("Owner link copied. Guard it."))}>Copy owner link</Button>
        {started && <div className="q-row end"><Button kind="danger" onClick={quit}>I quit.</Button></div>}
      </div>
    </div>
  );
}

function Friend({ p, setPool }: { p: P; setPool: (p: P) => void }) {
  const [flash, show] = useFlash();
  const saved = (() => { try { return JSON.parse(store.get(betKey(p.slug)) ?? "null") as { name: string; d: string | null } | null; } catch { return null; } })();
  const [mine, setMine] = useState(saved);
  const [editing, setEditing] = useState(!saved);
  const [name, setName] = useState(saved?.name ?? store.get("qdp:name") ?? "");
  const minD = maxDate(addDays(p.today, 1) > p.ends ? p.ends : addDays(p.today, 1), p.start);
  const [pick, setPick] = useState<string | null>(saved?.d ?? maxDate(QUITTERS_DAY, minD));
  const [busy, setBusy] = useState(false);
  const started = p.today >= p.start;

  const quick: [string, string | null][] = [
    [`${fmt(addDays(maxDate(p.today, p.start), 2))}`, addDays(maxDate(p.today, p.start), 2)],
    ["Quitter's Day ☠", QUITTERS_DAY],
    ["Jan 31", "2027-01-31"],
    ["Never. They'll make it.", null],
  ].filter(([, d]) => d === null || (d >= minD && d <= p.ends)) as [string, string | null][];

  async function bet(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { show("Put your name on it. Cowards bet anonymously. Well, sealed. Same thing."); return; }
    setBusy(true);
    try {
      setPool(await api.bet(p.slug, name.trim(), pick));
      const m = { name: name.trim(), d: pick };
      store.set(betKey(p.slug), JSON.stringify(m)); store.set("qdp:name", name.trim());
      setMine(m); setEditing(false);
      show(pick ? "Sealed. Now act supportive." : "Bold. Sealed.");
    } catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function nudge() { setPool(await api.nudge(p.slug)); show("Sent. They'll feel it."); }

  return (
    <div className="q-stack">
      <div>
        <p className="q-kicker">{p.name} swears they will</p>
        <h1 className="q-h1 res">“{p.resolution}”</h1>
        <p className="q-dim">{started ? `Day ${diff(p.today, p.start) + 1}. ${p.streak > 0 ? `${p.streak}-day streak. Still breathing.` : "No pulse today. Yet."}` : `The clock starts ${fmt(p.start)}. Betting's open now.`}</p>
      </div>

      {editing ? (
        <form className="q-card q-hot q-form" onSubmit={bet}>
          <p className="q-kicker">Place your bet</p>
          <p className="q-big-line">When does {p.name} quit?</p>
          <div className="q-chips">
            {quick.map(([l, d]) => <button type="button" key={l} className={`q-chip ${pick === d ? "on" : ""}`} onClick={() => setPick(d)}>{l}</button>)}
          </div>
          <label>Or pick the exact day
            <input type="date" min={minD} max={p.ends} value={pick ?? ""} onChange={e => setPick(e.target.value || null)} />
          </label>
          <label>Your name
            <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Sam" />
          </label>
          <p className="q-dim">Bets are sealed. {p.name} can pay $5 to see who bet what. Choose accordingly.</p>
          <Button type="submit" disabled={busy}>{busy ? "Sealing…" : pick ? `Seal it: dead by ${fmt(pick)}` : "Seal it: they'll make it"}</Button>
        </form>
      ) : (
        <div className="q-card q-hot">
          <p className="q-kicker">Your sealed bet</p>
          <p className="q-big-line">{mine?.d ? `Dead by ${fmt(mine.d)}.` : `${p.name} makes it to ${fmt(FINISH)}.`}</p>
          <div className="q-row">
            <Button onClick={nudge}>👊 Send a “don't you dare”</Button>
            <Button kind="ghost" onClick={() => setEditing(true)}>Change bet</Button>
          </div>
        </div>
      )}
      {flash && <p className="q-flash" role="status">{flash}</p>}

      <Odds p={p} />

      <div className="q-card">
        <p className="q-kicker">Fair's fair</p>
        <p className="q-big-line">Now let them bet on you.</p>
        <p className="q-dim">You just bet on a friend's failure. Least you can do is offer up your own.</p>
        <div className="q-row">
          <Link href="/start" className="q-btn q-main">Start my death pool</Link>
          <Button kind="ghost" onClick={() => shareLink(p).then(r => r === "copied" && show("Link copied."))}>Bring more bettors</Button>
        </div>
      </div>
    </div>
  );
}

function Tombstone({ p }: { p: P }) {
  const [flash, show] = useFlash();
  return (
    <div className="q-stack">
      <div className="q-tomb">
        <p className="q-kicker red">Here lies</p>
        <h1 className="q-h1 res">“{p.resolution}”</h1>
        <p className="q-tomb-dates">{fmt(p.start)} – {fmt(p.died_on)}</p>
        <p>Lived {p.days_alive} {p.days_alive === 1 ? "day" : "days"}. Survived by {p.bets} {p.bets === 1 ? "friend" : "friends"} who placed bets.</p>
        <p className="q-big-line">{headline(p)}</p>
        {p.winners?.[0] && <p className="q-dim">{p.winners.map(w => w.name).join(", ")} {p.winners[0].off === 0 ? "nailed the exact day." : `missed by ${p.winners[0].off} ${p.winners[0].off === 1 ? "day" : "days"}.`}</p>}
      </div>
      <div className="q-row">
        <Button onClick={() => shareCard(p).then(r => show(r === "downloaded" ? "Tombstone saved." : "Shared."))}>Share the tombstone</Button>
        <Link href="/start" className="q-btn q-ghost">{p.is_owner ? "Rise again" : "Start my own pool"}</Link>
      </div>
      {flash && <p className="q-flash" role="status">{flash}</p>}
    </div>
  );
}

function Survived({ p }: { p: P }) {
  const [flash, show] = useFlash();
  return (
    <div className="q-stack">
      <div className="q-tomb alive">
        <p className="q-kicker">Unkillable</p>
        <h1 className="q-h1 res">“{p.resolution}”</h1>
        <p className="q-big-line">{p.name} made it to {fmt(p.ends)}. {headline(p)}</p>
        {!!p.winners?.length && <p className="q-dim">Believers: {p.winners.map(w => w.name).join(", ")}. Buy them a drink.</p>}
      </div>
      <div className="q-row">
        <Button onClick={() => shareCard(p).then(r => show(r === "downloaded" ? "Card saved." : "Shared."))}>Rub it in</Button>
        <Link href="/start" className="q-btn q-ghost">Start my own pool</Link>
      </div>
      {flash && <p className="q-flash" role="status">{flash}</p>}
    </div>
  );
}
