import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { api, betKey, BUY, cleanX, FINISH, QUITTERS_DAY, store, tokenKey, type Pool as P } from "./api";
import { Calendar, DayList, Face } from "./Calendar";
import { addDays, diff, fmt, maxDate } from "./dates";
import { copy, downloadIcs, headline, poolUrl } from "./share";
import { Button, Shell } from "./Shell";
import { ShareSheet } from "./ShareSheet";
import { nw } from "./text";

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
    if (k || q.get("new")) history.replaceState(null, "", location.pathname);
    setToken(k ?? store.get(tokenKey(slug)));
  }, [slug]);

  const load = useCallback(async () => {
    try {
      const p = await api.get(slug, token);
      // Visiting by custom link: the private key is stored under the pool's code.
      const stored = p && !p.is_owner ? store.get(tokenKey(p.slug)) : null;
      if (p && stored && stored !== token) { setToken(stored); return; }
      setPool(p);
    } catch (e) { setErr((e as Error).message); setPool(null); }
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

function Who({ p }: { p: P }) {
  return (
    <div className="q-who">
      <Face name={p.name} x={p.x} size={34} />
      <span>{p.name}'s resolution{p.x && <a className="q-dim" href={`https://x.com/${p.x}`} target="_blank" rel="noopener"> @{p.x}</a>}</span>
    </div>
  );
}

function useNote(): [string, (s: string) => void] {
  const [m, setM] = useState("");
  const show = useCallback((s: string) => { setM(s); window.setTimeout(() => setM(""), 3500); }, []);
  return [m, show];
}

const CHECKIN_LINES = [
  "Checked in. Somebody just lost a little hope.",
  "Day logged. Your doubters are getting nervous.",
  "Another day they were wrong.",
  "Checked in. Champions don't take days off. Neither did you.",
  "Logged. Somewhere a friend just changed their bet.",
];
const busiestName = (p: P) => { const d = busiest(p); return d ? p.guesses.find(g => g.d === d && g.name)?.name ?? null : null; };
const busiest = (p: P) => p.hist.reduce<{ d: string; n: number } | null>((a, h) => (!a || h.n > a.n ? h : a), null)?.d ?? null;

function Board({ p, selected, onSelect, mine, you }: { p: P; selected: string | null; onSelect: (d: string) => void; mine?: string | null; you?: boolean }) {
  const believers = p.guesses.filter(g => !g.d);
  return (
    <div className="q-board">
      <p className="q-odds">{headline(p, you ? "you" : "them")}</p>
      <Calendar start={p.start} ends={p.ends} today={p.today} bets={p.guesses} days={p.days} diedOn={p.died_on} selected={selected} onSelect={onSelect} mine={mine} />
      <DayList d={selected} bets={p.guesses} believers={believers} />
    </div>
  );
}

function Owner({ p, token, setPool, isNew }: { p: P; token: string; setPool: (p: P) => void; isNew: boolean }) {
  const [note, show] = useNote();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [sel, setSel] = useState<string | null>(busiest(p));
  const [handle, setHandle] = useState("");
  const [handleOk, setHandleOk] = useState<boolean | null>(null);
  const started = p.today >= p.start;
  const since = p.last ?? addDays(p.start, -1);
  const missedYesterday = started && !p.checked_today && diff(p.today, since) >= 2;
  const day = started ? diff(p.today, p.start) + 1 : 0;
  const privateLink = `${poolUrl(p)}?k=${token}`;

  async function checkIn() {
    setBusy(true);
    try { setPool(await api.checkIn(p.slug, token)); show(CHECKIN_LINES[Math.floor(Math.random() * CHECKIN_LINES.length)]); }
    catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function quit() {
    if (!confirm("Quit for good? The friend whose date is closest to today wins.")) return;
    setPool(await api.quit(p.slug, token));
  }
  const redeem = useCallback(async (quiet = false) => {
    const r = await api.redeem(p.slug, token);
    if (r.ok) {
      const applied = Object.values(r.results ?? {}).flat();
      setPool(await api.get(p.slug, token) as P);
      if (applied.includes("applied")) { setPaying(false); show("Done. It's on your pool now."); }
      else if (applied.includes("handle_taken")) show("Someone grabbed that link first. Reply to your Stripe receipt for a refund.");
      else if (!quiet) show("No new payment found yet. Give it a few seconds.");
    } else if (!quiet) show(r.error === "payments_not_configured" ? "Payments aren't switched on yet." : "Couldn't check payments. Try again.");
  }, [p.slug, token, setPool, show]);
  useEffect(() => {
    if (!paying) return;
    const onFocus = () => { void redeem(true); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [paying, redeem]);
  useEffect(() => {
    const h = handle.trim().toLowerCase();
    if (h.length < 3) { setHandleOk(null); return; }
    const t = window.setTimeout(() => { api.handleAvailable(h).then(setHandleOk).catch(() => setHandleOk(null)); }, 350);
    return () => window.clearTimeout(t);
  }, [handle]);

  const buy = (url: string, ref: string) => (
    { href: `${url}?client_reference_id=${encodeURIComponent(ref)}`, target: "_blank", rel: "noopener", onClick: () => setPaying(true) }
  );

  return (
    <div className="q-pool">
      {isNew && (
        <div className="q-new">
          <p><b>It's official.</b> {nw("Send the link to the friends (and followers) most likely to bet against you.")}</p>
          <div className="q-row">
            <Button onClick={() => setSheet(true)}>Share</Button>
            <a className="q-btn q-plain" href={`sms:?&body=${encodeURIComponent(`My private Resolutions With Friends link (check in here): ${privateLink}`)}`}>Text myself my private link</a>
          </div>
        </div>
      )}

      <Who p={p} />
      <h1 className="q-h1 res">{p.resolution}</h1>

      <div className="q-today">
        {!started ? (
          <p className="q-big">{nw(`Starts ${fmt(p.start)}. Your friends are already picking dates.`)}</p>
        ) : (
          <>
            <p className="q-day">Day {day}<span>{p.streak}-day streak{p.shields_left > 0 ? ` · ${p.shields_left} ${p.shields_left === 1 ? "shield" : "shields"} ready` : ""}</span></p>
            {missedYesterday && <p className="q-warn">{nw(`You missed yesterday. Somewhere, ${busiestName(p) ?? "a friend"} is smiling. Miss today and it's over${p.shields_left > 0 ? " (your shield covers one day)" : ""}.`)}</p>}
            {p.checked_today
              ? <p className="q-big done">Checked in for today.</p>
              : <Button onClick={checkIn} disabled={busy}>{busy ? "Saving…" : "Check in for today"}</Button>}
          </>
        )}
        {note && <p className="q-note" role="status">{note}</p>}
      </div>

      <Board p={p} selected={sel} onSelect={setSel} you />
      {p.nudges > 0 && <p className="q-dim">{p.nudges} {p.nudges === 1 ? "nudge" : "nudges"} from friends.</p>}

      <div className="q-row">
        <Button onClick={() => setSheet(true)}>Share your pool</Button>
      </div>

      {sheet && <ShareSheet p={p} onClose={() => setSheet(false)} />}
      <details className="q-more" open={paying || undefined}>
        <summary>Upgrades and settings</summary>
        {p.anons > 0 && !p.revealed && (
          <div>
            <h2 className="q-h3">{p.anons} anonymous {p.anons === 1 ? "bet" : "bets"}</h2>
            <p className="q-dim">See who's hiding. $5, one time, includes anonymous bets placed later.</p>
            <a className="q-btn q-plain" {...buy(BUY.unmask, p.slug)}>Unmask for $5</a>
          </div>
        )}
        <div>
          <h2 className="q-h3">Streak shield, $3</h2>
          <p className="q-dim">Covers one missed day automatically. Your friends will see it on the calendar.</p>
          <a className="q-btn q-plain" {...buy(BUY.shield, p.slug)}>Buy a shield</a>
        </div>
        <div>
          <h2 className="q-h3">Custom link, $9</h2>
          {p.handle ? <p className="q-dim">Your link: <b>{location.host}/{p.handle}</b></p> : (
            <>
              <p className="q-dim">Swap the random code for your name: {location.host}/<b>{handle || "yourname"}</b></p>
              <div className="q-row">
                <input className="q-input" value={handle} maxLength={20} placeholder="yourname" aria-label="Custom link"
                  onChange={e => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
                {handleOk && <a className="q-btn q-plain" {...buy(BUY.handle, `${p.slug}__${handle}`)}>Get it for $9</a>}
              </div>
              {handleOk === false && <p className="q-err">That one's taken.</p>}
            </>
          )}
        </div>
        {paying && <div><Button onClick={() => redeem()}>I've paid</Button></div>}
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
        {started && <div><h2 className="q-h3">Quit</h2><Button kind="danger" onClick={quit}>I quit</Button></div>}
      </details>
    </div>
  );
}

function Friend({ p, setPool }: { p: P; setPool: (p: P) => void }) {
  const [note, show] = useNote();
  const saved = useMemo(() => { try { return JSON.parse(store.get(betKey(p.slug)) ?? "null") as { name: string; d: string | null } | null; } catch { return null; } }, [p.slug]);
  const [mine, setMine] = useState(saved);
  const [editing, setEditing] = useState(!saved);
  const [name, setName] = useState(saved?.name ?? store.get("qdp:name") ?? "");
  const [pick, setPick] = useState<string | null | undefined>(saved ? saved.d : undefined);
  const [anon, setAnon] = useState(false);
  const [email, setEmail] = useState("");
  const [x, setX] = useState(store.get("qdp:x") ?? "");
  const [sel, setSel] = useState<string | null>(saved?.d ?? busiest(p));
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const started = p.today >= p.start;
  const first = maxDate(p.today, p.start);
  const quick = ([
    ["Quitter's Day", QUITTERS_DAY],
    [fmt(addDays(first, 2)), addDays(first, 2)],
    [fmt(addDays(first, 4)), addDays(first, 4)],
    ["Jan 20", "2027-01-20"],
    ["Jan 31", "2027-01-31"],
  ] as [string, string | null][])
    .filter(([, d], i, all) => d !== null && d > p.today && d <= p.ends && all.findIndex(([, x]) => x === d) === i)
    .sort((a, b) => (a[1]! < b[1]! ? -1 : 1)).slice(0, 3).concat([["Never", null]]);
  const top = busiest(p);

  function choose(d: string) { setSel(d); if (editing && d > p.today) setPick(d); }

  async function bet(e: React.FormEvent) {
    e.preventDefault();
    if (pick === undefined) { show("Tap a date on the calendar, or pick 'They make it'."); return; }
    if (!name.trim()) { show("Add your name."); return; }
    setBusy(true);
    try {
      setPool(await api.bet(p.slug, name.trim(), pick, anon, email.trim(), x));
      store.set("qdp:x", cleanX(x) ?? "");
      const m = { name: name.trim(), d: pick };
      store.set(betKey(p.slug), JSON.stringify(m)); store.set("qdp:name", name.trim());
      setMine(m); setEditing(false); setSheet(true);
    } catch (e) { show((e as Error).message); }
    setBusy(false);
  }
  async function nudge() { setPool(await api.nudge(p.slug)); show(`Nudge sent to ${p.name}.`); }

  return (
    <div className="q-pool">
      {editing && !mine ? (
        <div className="q-request">
          <Face name={p.name} x={p.x} size={64} />
          <p className="q-request-from">{nw(`${p.name} invited you to call it`)}</p>
          <h1 className="q-h1 res">{nw(p.resolution)}</h1>
          <p className="q-dim">{nw(p.bets ? `${p.bets} ${p.bets === 1 ? "friend has" : "friends have"} picked.${top ? ` Most think ${fmt(top)}.` : ""}` : "Nobody has picked yet. Go first.")}</p>
          <p className="q-request-ask">When does {p.name} quit?</p>
          <div className="q-amounts">
            {quick.map(([l, d]) => <button key={l} type="button" className={`q-amount ${pick === d ? "on" : ""}`} aria-pressed={pick === d} onClick={() => { setPick(d); if (d) setSel(d); }}>{l}</button>)}
          </div>
          <p className="q-fine">{nw("Or tap any day on the calendar below. Free, no account.")}</p>
        </div>
      ) : (
        <>
          <Who p={p} />
          <h1 className="q-h1 res">{p.resolution}</h1>
        </>
      )}
      <p className="q-dim">{started ? `Day ${diff(p.today, p.start) + 1}. ${p.checked_today ? "Checked in today." : "Hasn't checked in today."}` : `Starts ${fmt(p.start)}.`}</p>

      {editing ? (
        <form className="q-form q-bet" onSubmit={bet}>
          <h2 className="q-h3">{mine ? "Change your pick" : "Or pick the exact day"}</h2>
          <Calendar start={p.start} ends={p.ends} today={p.today} bets={p.guesses} days={p.days} selected={pick ?? sel} onSelect={choose} />
          <DayList d={sel} bets={p.guesses} believers={p.guesses.filter(g => !g.d)} />
          <button type="button" className={`q-chip ${pick === null ? "on" : ""}`} aria-pressed={pick === null} onClick={() => setPick(null)}>They make it to {fmt(FINISH)}</button>
          <div className="q-two">
            <label>Your name
              <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Sam" autoComplete="given-name" />
            </label>
            {!anon && <label><span>X handle <span className="q-opt">optional</span></span>
              <input value={x} maxLength={40} onChange={e => setX(e.target.value)} placeholder="@you" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </label>}
          </div>
          <label className="q-check"><input type="checkbox" checked={anon} onChange={e => setAnon(e.target.checked)} /> Bet anonymously (shows as "?" on the calendar)</label>
          <label><span>Email me when something happens <span className="q-opt">optional</span></span>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </label>
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : pick === undefined ? "Pick a date first" : pick ? `Bet on ${fmt(pick)}` : "Bet they make it"}</Button>
          {anon && <p className="q-fine">{p.name} can pay to unmask anonymous bets, so it's not a perfect disguise.</p>}
        </form>
      ) : (
        <>
          <div className="q-mybet">
            <p className="q-big">Your bet: {mine?.d ? fmt(mine.d) : `${p.name} makes it to ${fmt(FINISH)}`}.</p>
            <p className="q-dim">{nw("Now get the rest of the group chat on the record.")}</p>
            <div className="q-row">
              <Button onClick={() => setSheet(true)}>Share my pick</Button>
              <Button kind="plain" onClick={nudge}>Nudge {p.name}</Button>
              <Button kind="plain" onClick={() => setEditing(true)}>Change my bet</Button>
            </div>
          </div>
          <Board p={p} selected={sel} onSelect={setSel} mine={mine?.d} />
        </>
      )}
      {sheet && <ShareSheet p={p} bet={mine?.d ?? null} onClose={() => setSheet(false)} />}
      {note && <p className="q-note" role="status">{note}</p>}

      <div className="q-yours">
        <p><b>Your turn.</b> {nw("You just bet against a friend. Let them return the favor.")}</p>
        <Link href="/start" className="q-btn q-plain">Start your pool</Link>
      </div>
    </div>
  );
}

function Dead({ p }: { p: P }) {
  const [note] = useNote();
  const [sheet, setSheet] = useState(false);
  const [sel, setSel] = useState<string | null>(p.died_on);
  const w = p.winners?.[0];
  const wn = (x: { name: string | null }) => x.name ?? "Someone anonymous";
  return (
    <div className="q-pool">
      <div className="center">
        <Who p={p} />
        <p className="q-kicker">Quit on {fmt(p.died_on)}</p>
        <h1 className="q-h1 res">{nw(p.resolution)}</h1>
        <p className="q-big">{nw(`${p.name} lasted ${p.days_alive} ${p.days_alive === 1 ? "day" : "days"}. ${w ? `${wn(w)} saw it coming.` : "Nobody saw it coming. Not even close."}`)}</p>
        {w && <p className="q-dim">{p.winners!.map(wn).join(" and ")} {w.off === 0 ? "picked the exact day. Cold." : `${p.winners!.length > 1 ? "were" : "was"} closest, ${w.off} ${w.off === 1 ? "day" : "days"} off.`}</p>}
        <div className="q-row center">
          <Button onClick={() => setSheet(true)}>Share</Button>
          <Link href="/start" className="q-btn q-plain">{p.is_owner ? "Run it back" : "Start your pool"}</Link>
        </div>
        {note && <p className="q-note" role="status">{note}</p>}
      </div>
      <Board p={p} selected={sel} onSelect={setSel} />
      {sheet && <ShareSheet p={p} onClose={() => setSheet(false)} />}
    </div>
  );
}

function Survived({ p }: { p: P }) {
  const [note] = useNote();
  const [sheet, setSheet] = useState(false);
  const [sel, setSel] = useState<string | null>(busiest(p));
  const wrong = p.bets - p.believers;
  return (
    <div className="q-pool">
      <div className="center">
        <Who p={p} />
        <p className="q-kicker">Made it to {fmt(p.ends)}</p>
        <h1 className="q-h1 res">{nw(p.resolution)}</h1>
        <p className="q-big">{nw(`${wrong} ${wrong === 1 ? "friend" : "friends"} bet against ${p.name}. All of them were wrong.`)}</p>
        {!!p.winners?.length && <p className="q-dim">Believed the whole time: {p.winners.map(x => x.name ?? "someone anonymous").join(", ")}.</p>}
        <div className="q-row center">
          <Button onClick={() => setSheet(true)}>Share</Button>
          <Link href="/start" className="q-btn q-plain">Start your pool</Link>
        </div>
        {note && <p className="q-note" role="status">{note}</p>}
      </div>
      <Board p={p} selected={sel} onSelect={setSel} />
      {sheet && <ShareSheet p={p} onClose={() => setSheet(false)} />}
    </div>
  );
}
