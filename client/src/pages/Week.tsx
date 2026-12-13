import { useEffect, useState } from "react";
import { Link } from "wouter";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";
import { CHECKIN_DELAY, DAY, bare, noteOpens } from "../../../shared/rules";
import { trpc } from "@/lib/trpc";
import { browserKey, mine, ownerToken } from "@/lib/me";
import { Problem } from "@/ui";

type Data = inferRouterOutputs<AppRouter>["get"];
type Meta = inferRouterOutputs<AppRouter>["meta"];
type Answer = "yes" | "no" | "excuse";

const WEEK = 7 * DAY;
const HIT: Record<string, string> = { clap: "sent you a slow clap", horn: "blew an air horn for you", roast: "roasted you" };
const TAKE = { fair: "Fair trade", easy: "Too easy", doomed: "No way you last" } as const;
const day = (ms: number) => new Date(ms).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/Los_Angeles" });
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const total = (m: Meta) => Math.ceil((m.end - m.start - CHECKIN_DELAY) / WEEK);
const made = (w: Data["weeks"][number]) => w.answer === "yes" || w.verdict === "accepted";

/** One box per check-in of the season, so a missed week never wipes out the others. */
function Boxes({ p, m }: { p: Data; m: Meta }) {
  return <ol className="boxes">{Array.from({ length: total(m) }, (_, i) => {
    const w = p.weeks.find(x => x.week === i);
    const past = p.currentWeek === null ? m.now >= m.end : i < p.currentWeek;
    const [state, mark, says] = w
      ? made(w) ? ["made", "✓", "made"] : w.verdict === "open" ? ["waiting", "?", "waiting on friends"] : ["missed", "✕", "missed"]
      : i === p.currentWeek ? ["now", "", "open now"] : past ? ["blank", "–", "no answer"] : ["ahead", "", "to come"];
    return <li key={i} className={state} aria-label={`Week ${i + 1}, ${says}`}>{mark}</li>;
  })}</ol>;
}

export default function Week() {
  const slug = mine() ?? "";
  const token = ownerToken(slug);
  const utils = trpc.useUtils();
  const pact = trpc.get.useQuery({ slug, ownerToken: token, nodKey: browserKey() }, { enabled: !!slug, refetchInterval: 15_000 });
  const meta = trpc.meta.useQuery();
  const [screen, setScreen] = useState<"home" | "ask" | "done">("home");
  const [answered, setAnswered] = useState<Answer>("yes");
  const [excuse, setExcuse] = useState<string | null>(null);
  const check = trpc.checkIn.useMutation({
    onSuccess: async (_, v) => { setAnswered(v.answer); await utils.get.invalidate(); setScreen("done"); },
  });
  document.title = "This week";
  const track = trpc.track.useMutation();
  const found = !!pact.data;
  useEffect(() => { if (found && token) track.mutate({ slug, browserKey: browserKey(), kind: "open" }); }, [found, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const p = pact.data, m = meta.data;
  if (!slug || !token) return <main className="week"><h1>Nothing to check in on yet.</h1><Link className="button primary" href="/make">Make your resolution</Link></main>;
  if (!p || !m) return <main className="week"><Problem error={pact.error ?? meta.error} />{!pact.error && !meta.error && <p>Loading…</p>}</main>;

  const open = p.currentWeek !== null && !p.answeredThisWeek && p.ending !== "buried";
  const of = p.currentWeek === null ? "" : `Week ${p.currentWeek + 1} of ${total(m)}`;
  const nextAt = m.start + CHECKIN_DELAY + (p.currentWeek === null ? 0 : (p.currentWeek + 1) * WEEK);
  const next = nextAt < m.end ? nextAt : null;
  const send = (answer: Answer) => check.mutate({ slug, ownerToken: token, answer, excuse: answer === "excuse" ? excuse ?? "" : undefined });

  if (screen === "ask" && open) return <main className="week">
    <header><span>{of}</span><button className="quiet" onClick={() => setScreen("home")}>Close</button></header>
    <div className="ask">
      <h1>Did you {lower(bare(p.goal))}?</h1>
      <p className="muted">You are trading in <span className="under">{bare(p.price)}</span>.</p>
    </div>
    {excuse === null ? <>
      <button className="primary" disabled={check.isPending} onClick={() => send("yes")}>Yes, I did</button>
      <button disabled={check.isPending} onClick={() => send("no")}>Not this week</button>
      <button onClick={() => setExcuse("")}>Tell them what happened</button>
    </> : <form onSubmit={e => { e.preventDefault(); send("excuse"); }}>
      <label>What happened?<textarea autoFocus required maxLength={200} value={excuse} onChange={e => setExcuse(e.target.value)} /></label>
      <button className="primary" disabled={check.isPending}>Send to my friends</button>
      <button type="button" onClick={() => setExcuse(null)}>Back</button>
    </form>}
    <Problem error={check.error} />
  </main>;

  if (screen === "done") {
    const count = p.weeks.filter(made).length;
    const names = p.witnesses.map(w => w.name);
    const news = answered === "yes" ? `${of.split(" of")[0]} done. I said I would ${lower(bare(p.goal))}, and I did.`
      : answered === "no" ? `I missed ${of.split(" of")[0].toLowerCase()}. Give me a hard time.` : "I have an excuse this week. Come vote on it.";
    const link = names.length < 2 ? `${location.origin}/join/${slug}#${p.inviteCode}` : `${location.origin}/r/${slug}`;
    return <main className="week">
      <header><span>{of}</span><button className="quiet" onClick={() => setScreen("home")}>Close</button></header>
      <h1>{answered === "yes" ? `That is ${count} ${count === 1 ? "week" : "weeks"} made.` : answered === "no" ? "Noted. Next week is a new box." : "Sent. Your friends decide."}</h1>
      <Boxes p={p} m={m} />
      <section className="card">
        <h2>Tell your friends</h2>
        <p>“{news}”</p>
        <a className="button primary" href={`sms:?&body=${encodeURIComponent(`${news} ${link}`)}`}>Text {names.length ? names.join(" and ") : "a friend"}</a>
      </section>
      {next && <p className="muted">Next check-in opens {day(next)}.</p>}
      <button className="end" onClick={() => setScreen("home")}>Back to this week</button>
    </main>;
  }

  const nudges = p.witnesses.filter(w => w.bs).map(w => <li key={`w${w.id}`}>{w.name} says: {w.bs}</li>);
  const verdicts = (Object.keys(TAKE) as (keyof typeof TAKE)[]).filter(k => p.takes[k])
    .map(k => <li key={k}>{p.takes[k]} said your trade is “{TAKE[k]}”.</li>);
  const hits = p.hits.slice(0, 3).map(h => <li key={h.id}>{h.fromName} {HIT[h.kind]}{h.note ? `: “${h.note}”` : "."}</li>);
  const sealed = p.notes.filter(n => noteOpens(n.slot, m) <= m.now && n.body).slice(-1)
    .map(n => <li key={`n${n.id}`}>{n.fromName}’s note opened: “{n.body}”</li>);
  const waiting = p.notes.filter(n => noteOpens(n.slot, m) > m.now).length;
  const news = [...sealed, ...(waiting ? [<li key="wait">{waiting} sealed {waiting === 1 ? "note is" : "notes are"} waiting.</li>] : []), ...hits, ...nudges, ...verdicts];
  const answeredCount = p.weeks.length;

  return <main className="week">
    <header><Link href="/" className="brand">Resolutions With Friends</Link><Link href="/store">Store</Link></header>
    <h1>{p.ending === "buried" ? "This one is buried." : open ? <>Your <span className="whole">check-in</span> is ready.</>
      : p.answeredThisWeek ? "You are checked in."
      : m.now < m.start + CHECKIN_DELAY ? <>Your first <span className="whole">check-in</span> is coming.</> : "That is the season."}</h1>
    <section className="card">
      {open ? <>
        <p>This week, did you <span className="under">{lower(bare(p.goal))}</span>?</p>
        <button className="primary" onClick={() => { setExcuse(null); check.reset(); setScreen("ask"); }}>Check in</button>
      </> : <>
        <p>You said you will <span className="under">{lower(bare(p.goal))}</span>.</p>
        {p.ending !== "buried" && next && <p className="muted">Next check-in opens {day(next)}.</p>}
      </>}
    </section>
    <section>
      <h2>Your {total(m)} weeks</h2>
      <p className="muted">{answeredCount === 0 ? "A missed week costs one box, not the season." : `${p.weeks.filter(made).length} made so far.`}</p>
      <Boxes p={p} m={m} />
    </section>
    <section>
      <h2>Your friends</h2>
      {news.length ? <ul>{news}</ul> : <p>{p.witnesses.length ? "Quiet so far." : <Link href={`/r/${slug}`}>Invite friends and fill your notes</Link>}</p>}
    </section>
    <nav className="tabs">
      <Link href="/week" aria-current="page">This week</Link>
      <Link href={`/r/${slug}`}>So far</Link>
      <Link href="/wall">Wall</Link>
    </nav>
  </main>;
}
