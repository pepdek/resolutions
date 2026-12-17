import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, QUITTERS_DAY, type Wall } from "./api";
import { Calendar, DayList, type Bet } from "./Calendar";
import { addDays, fmt } from "./dates";
import { Shell } from "./Shell";
import { seedOf, Tomb } from "./Tomb";

// Example pool for the hero. Labeled as an example on the page.
const DEMO_BETS: Bet[] = [
  { name: "Jo", d: "2027-01-04" }, { name: "Mia", d: "2027-01-08" }, { name: "Dev", d: "2027-01-08" },
  { name: "Kat", d: "2027-01-08" }, { name: "Sam", d: "2027-01-09" }, { name: "Luis", d: "2027-01-14" },
  { name: null, anon: true, d: "2027-01-14" }, { name: "Ana", d: "2027-01-22" }, { name: "Mom", d: null },
];
const DEMO_DAYS = Array.from({ length: 8 }, (_, i) => ({ d: addDays("2027-01-01", i), k: "checkin" as const }));

export default function Landing() {
  const [sel, setSel] = useState<string | null>("2027-01-09");
  return (
    <Shell title="Resolutions With Friends: your friends bet on the day you quit" cta={false}>
      <section className="q-hero">
        <div className="q-hero-copy">
          <p className="q-kicker">Most resolutions die quietly. Yours won't.</p>
          <h1 className="q-h1">Your friends bet on the day you quit.</h1>
          <p className="q-lede">It's a baby due-date pool for your New Year's resolution. Friends pick the day they think you'll give up. You check in once a day. Make it to Feb 15 and they all lose.</p>
          <Link href="/start" className="q-btn q-main">Start your pool</Link>
          <p className="q-fine">Free for you and everyone who bets. No account.</p>
          <p className="q-why">Why it works: you'll quit on yourself. You won't quit while Sam is waiting for Jan 8.</p>
        </div>
        <figure className="q-hero-cal">
          <div className="q-demo-head">
            <p className="q-eyebrow">Example: Pep's resolution</p>
            <p className="q-demo-res">Run every day</p>
          </div>
          <Calendar start="2027-01-01" ends="2027-02-15" today="2027-01-11" bets={DEMO_BETS} days={DEMO_DAYS} diedOn="2027-01-09" selected={sel} onSelect={setSel} />
          <DayList d={sel} bets={DEMO_BETS} believers={DEMO_BETS.filter(b => !b.d)} />
          <figcaption>Checked in 8 days, then quit. Sam picked Jan 9.</figcaption>
        </figure>
      </section>

      <ol className="q-how">
        <li><b>You post one resolution.</b> Send the link to friends and followers.</li>
        <li><b>They each pick a date.</b> Names go on your calendar.</li>
        <li><b>You check in daily.</b> Miss two days in a row and it's over.</li>
      </ol>

      <TheWall />
    </Shell>
  );
}

function TheWall() {
  const [wall, setWall] = useState<Wall | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    const load = () => api.wall().then(w => live && setWall(w)).catch(() => live && setErr(true));
    void load();
    const t = window.setInterval(load, 30000);
    return () => { live = false; window.clearInterval(t); };
  }, []);
  const s = wall?.stats;
  const quittersDay = s?.today === QUITTERS_DAY;

  return (
    <section className="q-wall" aria-labelledby="wall-h">
      {s && (quittersDay || s.died_today > 0) && (
        <p className={`q-live ${quittersDay ? "qd" : ""}`} role="status">
          <span className="q-live-dot" aria-hidden="true" />
          {quittersDay ? "It's Quitter's Day. " : ""}<b>{s.died_today.toLocaleString()}</b> {s.died_today === 1 ? "resolution has" : "resolutions have"} died today.
        </p>
      )}
      <div className="q-wall-head">
        <h2 id="wall-h" className="q-h2">The wall</h2>
        <p className="q-dim">Real resolutions that didn't make it, newest first. Updates live.</p>
        {s && s.alive + s.dead >= 25 && (
          <p className="q-stats">
            <span><b>{s.alive.toLocaleString()}</b> still alive</span>
            <span><b>{s.bets.toLocaleString()}</b> dates picked</span>
            <span><b>{s.dead.toLocaleString()}</b> dead</span>
          </p>
        )}
      </div>
      {err && <p className="q-dim">The wall didn't load. Refresh in a minute.</p>}
      {wall && !wall.dead.length && <p className="q-empty">Nothing here yet. The season starts Jan 1.</p>}
      {wall && wall.dead.length > 0 && (
        <ul className="q-graves">
          {wall.dead.map(g => (
            <li key={g.slug}>
              <Tomb e={{ title: g.resolution, dates: `${fmt(g.start)} – ${fmt(g.died_on)}`, top: g.name.toUpperCase() }} seed={seedOf(g.slug)} className="q-tomb-svg" tilt={(seedOf(g.slug) % 7) - 3} />
              <p>{g.days_alive} {g.days_alive === 1 ? "day" : "days"} · {g.bets} {g.bets === 1 ? "bet" : "bets"}{g.closest === 0 ? " · someone called the exact day" : ""}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
