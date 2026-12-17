import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { api, betKey, BUY_URL, FINISH, QUITTERS_DAY, store, tokenKey, type Pool as P } from "./api";
import { addDays, diff, fmt, maxDate } from "./dates";
import { copy, downloadIcs, headline, poolUrl, shareCard, shareLink } from "./share";
import { Button, Shell } from "./Shell";
import { seedOf, Tomb } from "./Tomb";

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

  if (pool === undefined) return <Shell><p className="q-dim">Loading…</p></Shell>;
  if (!pool) return <Shell><h1 className="q-h1 med">No pool here.</h1><p>{err || "Check the link and try again."}</p><Link href="/start" className="q-btn q-main">Start your pool</Link></Shell>;

  return (
    <Shell title={`${pool.name}: ${pool.resolution} · Resolutions With Friends`}>
      {pool.status === "dead" ? <Dead p={pool} /> :
        pool.status === "survived" ? <Survived p={pool} /> :
          pool.is_owner && token ? <Owner p={pool} token={token} setPool={setPool} isNew={isNew} /> :
            <Friend p={pool} setPool={setPool} />}
    </Shell>
  );
}

function useNote(): [string, (s: string) => void] {
  const [m, setM] = useState("");
  const show = useCallback((s: string) => { setM(s); window.setTimeout(() => setM(""), 3500); }, []);
  return [m, show];
}

function Odds({ p, you }: { p: P; you?: boolean }) {
  if (!p.bets) return <p className="q-odds">No bets yet.</p>;
  const max = Math.max(1, ...p.hist.map(h => h.n), p.believers);
  return (
    <div className="q-odds-wrap">
      <p className="q-odds">{headline(p, you ? "you" : "them")}</p>
      <div className="q-bars" aria-label="Bets by date">
        {p.hist.map(h => (
          <div className="q-bar" key={h.d}>
            <span>{fmt(h.d)}</span>
            <i style={{ width: `${(h.n / max) * 100}%` }} />
            <b>{h.n}</b>
          </div>
        ))}
        {p.believers > 0 && (
          <div className="q-bar yes"><span>Makes it</span><i style={{ width: `${(p.believers / max) * 100}%` }} /><b>{p.believers}</b></div>
        )}
      </div>
    </div>
  );
}

function Owner({ p, token, setPool, isNew }: { p: P; token: string; setPool: (p: P) => void; isNew: boolean }) {
  const [note, show] = useNote();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const started = p.today >= p.start;
  const since = p.last ?? addDays(p.start, -1);
  const missedYesterday = started && !p.checked_today && diff(p.today, since) >= 2;
  const day = started ? diff(p.today, p.start) + 1 : 0;
  const privateLink = `${poolUrl(p.slug)}?k=${token}`;

  async function checkIn() {
    setBusy(true);
    try { setPool(await api.checkIn(p.slug, token)); show("Checked in. Somebody just lost a little hope."); }
    catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function quit() {
    if (!confirm("Quit for good? The friend whose date is closest to today wins.")) return;
    setPool(await api.quit(p.slug, token));
  }
  const tryReveal = useCallback(async (quiet = false) => {
    const r = await api.reveal(p.slug, token);
    if (r.revealed) { setPaying(false); setPool(await api.get(p.slug, token) as P); }
    else if (!quiet) show(r.error === "payments_not_configured" ? "Payments aren't switched on yet." : "No payment found yet. Give it a few seconds.");
  }, [p.slug, token, setPool, show]);
  useEffect(() => {
    if (!paying) return;
    const onFocus = () => { void tryReveal(true); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [paying, tryReveal]);

  return (
    <div className="q-pool">
      {isNew && (
        <div className="q-new">
          <p><b>Your pool is open.</b> Send the link to the friends most likely to bet against you.</p>
          <div className="q-row">
            <Button onClick={() => shareLink(p).then(r => r === "copied" && show("Link copied."))}>Share link with friends</Button>
            <a className="q-btn q-plain" href={`sms:?&body=${encodeURIComponent(`My private Resolutions With Friends link (check in here): ${privateLink}`)}`}>Text myself my private link</a>
          </div>
        </div>
      )}

      <p className="q-eyebrow">{p.name}'s resolution</p>
      <h1 className="q-h1 res">{p.resolution}</h1>

      <div className="q-today">
        {!started ? (
          <p className="q-big">Starts {fmt(p.start)}. Friends can bet now.</p>
        ) : (
          <>
            <p className="q-day">Day {day}<span>{p.streak}-day streak</span></p>
            {missedYesterday && <p className="q-warn">You missed yesterday. Miss today and it's over.</p>}
            {p.checked_today
              ? <p className="q-big done">Checked in for today.</p>
              : <Button onClick={checkIn} disabled={busy}>{busy ? "Saving…" : "Check in for today"}</Button>}
          </>
        )}
        {note && <p className="q-note" role="status">{note}</p>}
      </div>

      <Odds p={p} you />
      {p.nudges > 0 && <p className="q-dim">{p.nudges} {p.nudges === 1 ? "nudge" : "nudges"} from friends.</p>}

      <div className="q-row">
        <Button kind="plain" onClick={() => shareLink(p).then(r => r === "copied" && show("Link copied."))}>Share link</Button>
        <Button kind="plain" onClick={() => shareCard(p).then(r => r === "downloaded" && show("Image saved."))}>Share image</Button>
      </div>

      {p.revealed && (
        <div className="q-names">
          <h2 className="q-h3">Who bet what</h2>
          <ul>
            {(p.guesses ?? []).map((g, i) => <li key={i}><b>{g.name}</b><span>{g.d ? fmt(g.d) : "Makes it"}</span></li>)}
            {!p.guesses?.length && <li className="q-dim">No bets yet.</li>}
          </ul>
        </div>
      )}

      <details className="q-more">
        <summary>More</summary>
        {!p.revealed && (
          <div>
            <h2 className="q-h3">See who bet what</h2>
            <p className="q-dim">$5, one time. Shows every name, including bets placed later.</p>
            <div className="q-row">
              <a className="q-btn q-plain" href={`${BUY_URL}?client_reference_id=${p.slug}`} target="_blank" rel="noopener" onClick={() => setPaying(true)}>Pay $5 to see names</a>
              {paying && <Button kind="plain" onClick={() => tryReveal()}>I've paid</Button>}
            </div>
          </div>
        )}
        <div>
          <h2 className="q-h3">Daily reminder</h2>
          <p className="q-dim">Adds a reminder to your calendar at the time you last checked in.</p>
          <Button kind="plain" onClick={() => downloadIcs(p)}>Add to calendar</Button>
        </div>
        <div>
          <h2 className="q-h3">Your private link</h2>
          <p className="q-dim">Anyone with this link can check in as you. Keep it to yourself.</p>
          <div className="q-row">
            <Button kind="plain" onClick={() => copy(privateLink).then(() => show("Private link copied."))}>Copy private link</Button>
            <a className="q-btn q-plain" href={`sms:?&body=${encodeURIComponent(privateLink)}`}>Text it to myself</a>
          </div>
        </div>
        {started && (
          <div>
            <h2 className="q-h3">Quit</h2>
            <Button kind="danger" onClick={quit}>I quit</Button>
          </div>
        )}
      </details>
    </div>
  );
}

function Friend({ p, setPool }: { p: P; setPool: (p: P) => void }) {
  const [note, show] = useNote();
  const saved = (() => { try { return JSON.parse(store.get(betKey(p.slug)) ?? "null") as { name: string; d: string | null } | null; } catch { return null; } })();
  const [mine, setMine] = useState(saved);
  const [editing, setEditing] = useState(!saved);
  const [name, setName] = useState(saved?.name ?? store.get("qdp:name") ?? "");
  const first = maxDate(p.today, p.start);
  const minD = addDays(p.today, 1) > p.ends ? p.ends : maxDate(addDays(p.today, 1), p.start);
  const [pick, setPick] = useState<string | null>(saved?.d ?? maxDate(QUITTERS_DAY, minD));
  const [busy, setBusy] = useState(false);
  const started = p.today >= p.start;

  const quick = ([
    [fmt(addDays(first, 2)), addDays(first, 2)],
    ["Quitter's Day, Jan 8", QUITTERS_DAY],
    ["Jan 31", "2027-01-31"],
    ["They make it", null],
  ] as [string, string | null][]).filter(([, d], i, all) => (d === null || (d >= minD && d <= p.ends)) && all.findIndex(([, x]) => x === d) === i);

  async function bet(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { show("Add your name."); return; }
    setBusy(true);
    try {
      setPool(await api.bet(p.slug, name.trim(), pick));
      const m = { name: name.trim(), d: pick };
      store.set(betKey(p.slug), JSON.stringify(m)); store.set("qdp:name", name.trim());
      setMine(m); setEditing(false);
    } catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function nudge() { setPool(await api.nudge(p.slug)); show(`Nudge sent to ${p.name}.`); }

  return (
    <div className="q-pool">
      <p className="q-eyebrow">{p.name}'s resolution</p>
      <h1 className="q-h1 res">{p.resolution}</h1>
      <p className="q-dim">{started ? `Day ${diff(p.today, p.start) + 1}. ${p.checked_today ? "Checked in today." : "Hasn't checked in today."}` : `Starts ${fmt(p.start)}.`}</p>

      {editing ? (
        <form className="q-form q-bet" onSubmit={bet}>
          <h2 className="q-h2">When will {p.name} quit?</h2>
          <div className="q-chips">
            {quick.map(([l, d]) => <button type="button" key={l} className={`q-chip ${pick === d ? "on" : ""}`} aria-pressed={pick === d} onClick={() => setPick(d)}>{l}</button>)}
          </div>
          <label>Or pick a date
            <input type="date" min={minD} max={p.ends} value={pick ?? ""} onChange={e => setPick(e.target.value || null)} />
          </label>
          <label>Your name
            <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Sam" autoComplete="given-name" />
          </label>
          <p className="q-fine">Bets are sealed. {p.name} can pay $5 to see who bet what, so choose wisely.</p>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Place my bet"}</Button>
        </form>
      ) : (
        <div className="q-mybet">
          <p className="q-big">Your bet: {mine?.d ? fmt(mine.d) : `${p.name} makes it to ${fmt(FINISH)}`}.</p>
          <div className="q-row">
            <Button onClick={nudge}>Nudge {p.name}</Button>
            <Button kind="plain" onClick={() => setEditing(true)}>Change my bet</Button>
          </div>
        </div>
      )}
      {note && <p className="q-note" role="status">{note}</p>}

      <Odds p={p} />

      <div className="q-yours">
        <p><b>Got a resolution of your own?</b> Let your friends bet on you.</p>
        <Link href="/start" className="q-btn q-plain">Start your pool</Link>
      </div>
    </div>
  );
}

function Dead({ p }: { p: P }) {
  const [note, show] = useNote();
  const w = p.winners?.[0];
  return (
    <div className="q-pool center">
      <Tomb e={{ title: p.resolution, dates: `${fmt(p.start)} – ${fmt(p.died_on)}`, footer: w ? `${w.name} called it` : undefined, top: `${p.name.toUpperCase()}'S` }} seed={seedOf(p.slug)} className="q-tomb-svg big" />
      <p className="q-big">Lasted {p.days_alive} {p.days_alive === 1 ? "day" : "days"}. {p.bets} {p.bets === 1 ? "friend" : "friends"} bet.</p>
      {w && <p className="q-dim">{p.winners!.map(x => x.name).join(" and ")} {w.off === 0 ? "picked the exact day." : `${p.winners!.length > 1 ? "were" : "was"} closest, ${w.off} ${w.off === 1 ? "day" : "days"} off.`}</p>}
      <div className="q-row center">
        <Button onClick={() => shareCard(p).then(r => r === "downloaded" && show("Image saved."))}>Share image</Button>
        <Link href="/start" className="q-btn q-plain">{p.is_owner ? "Start a new one" : "Start your pool"}</Link>
      </div>
      {note && <p className="q-note" role="status">{note}</p>}
    </div>
  );
}

function Survived({ p }: { p: P }) {
  const [note, show] = useNote();
  const wrong = p.bets - p.believers;
  return (
    <div className="q-pool center">
      <Tomb e={{ title: "Nobody", dates: `${fmt(p.start)} – ${fmt(p.ends)}`, footer: `${wrong} ${wrong === 1 ? "friend was" : "friends were"} wrong` }} seed={seedOf(p.slug)} className="q-tomb-svg big" />
      <p className="q-big">{p.name} made it to {fmt(p.ends)}: {p.resolution}.</p>
      {!!p.winners?.length && <p className="q-dim">Believed the whole time: {p.winners.map(x => x.name).join(", ")}.</p>}
      <div className="q-row center">
        <Button onClick={() => shareCard(p).then(r => r === "downloaded" && show("Image saved."))}>Share image</Button>
        <Link href="/start" className="q-btn q-plain">Start your pool</Link>
      </div>
      {note && <p className="q-note" role="status">{note}</p>}
    </div>
  );
}
