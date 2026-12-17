import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, type Wall } from "./api";
import { fmt } from "./dates";
import { Shell } from "./Shell";
import { seedOf, Tomb } from "./Tomb";

export default function Landing() {
  return (
    <Shell title="Resolutions With Friends: your friends bet on the day you quit" cta={false}>
      <section className="q-hero">
        <div className="q-hero-copy">
          <h1 className="q-h1">Your friends bet on the day you quit.</h1>
          <p className="q-lede">Post your New Year's resolution. Friends secretly pick the date they think you'll give up. Check in once a day. Make it to Feb 15 and every one of them loses.</p>
          <Link href="/start" className="q-btn q-main">Start your pool</Link>
          <p className="q-fine">Free. No account. Takes about 20 seconds.</p>
        </div>
        <figure className="q-hero-art">
          <Tomb e={{ title: "Run every day", dates: "Jan 1 – Jan 9", footer: "Sam called it" }} seed={3} className="q-tomb-svg" />
          <figcaption>Example: four friends bet on this one. Sam picked Jan 9.</figcaption>
        </figure>
      </section>

      <ol className="q-how">
        <li><b>You post one resolution.</b> Send the link to your friends.</li>
        <li><b>They each bet a date.</b> Bets are sealed.</li>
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

  return (
    <section className="q-wall" aria-labelledby="wall-h">
      <div className="q-wall-head">
        <h2 id="wall-h" className="q-h2">The wall</h2>
        <p className="q-dim">Real resolutions that didn't make it, newest first. Updates live.</p>
        {wall && (
          <p className="q-stats">
            <span><b>{wall.stats.alive.toLocaleString()}</b> still alive</span>
            <span><b>{wall.stats.bets.toLocaleString()}</b> bets placed</span>
            <span><b>{wall.stats.dead.toLocaleString()}</b> dead</span>
          </p>
        )}
      </div>
      {err && <p className="q-dim">The wall didn't load. Refresh in a minute.</p>}
      {wall && !wall.dead.length && (
        <p className="q-empty">Nothing here yet. The season starts Jan 1, and the first ones usually go within a week.</p>
      )}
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
