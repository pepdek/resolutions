import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, QUITTERS_DAY, type Wall } from "./api";
import { Calendar, DayList, Face, type Bet } from "./Calendar";
import { addDays, diff, fmt } from "./dates";
import { Shell } from "./Shell";
import { nw } from "./text";

// Example pool for the hero. Labeled as an example on the page.
const DEMO_BETS: Bet[] = [
  { name: "Jo", d: "2027-01-04" }, { name: "Mia", d: "2027-01-08" }, { name: "Dev", d: "2027-01-08" },
  { name: "Kat", d: "2027-01-08" }, { name: "Sam", d: "2027-01-09" }, { name: "Luis", d: "2027-01-14" },
  { name: null, anon: true, d: "2027-01-14" }, { name: "Ana", d: "2027-01-22" }, { name: "Mom", d: null },
];
const DEMO_DAYS = Array.from({ length: 8 }, (_, i) => ({ d: addDays("2027-01-01", i), k: "checkin" as const }));

export type Row = { slug: string; handle: string | null; name: string; x: string | null; resolution: string; start: string;
  kept: number; bets: number; against: number; median: string | null; at_risk: boolean };

// Shown only until real pools exist, and labeled as examples.
const EXAMPLE_ROWS: Row[] = ([
  ["Maya", "Run every single day", 45, 14, 13, "2027-01-08"], ["Jordan", "Ship a side project a month", 44, 9, 9, "2027-01-15"],
  ["Pep", "Don't text my ex", 44, 22, 21, "2027-01-04"], ["Ari", "Read 10 pages every night", 41, 6, 5, "2027-01-19"],
  ["Chris", "No DoorDash", 39, 11, 11, "2027-01-08"], ["Dana", "Post on X every day", 37, 8, 6, "2027-01-11"],
  ["Luis", "Phone out of the bedroom", 33, 5, 5, "2027-01-09"],
] as [string, string, number, number, number, string][]).map(([name, resolution, kept, bets, against, median], i) =>
  ({ slug: `ex${i}`, handle: null, name, x: null, resolution, start: "2027-01-01", kept, bets, against, median, at_risk: i === 4 }));

const FAQ: [string, string][] = [
  ["Is it really free?", "Free for you and free for every friend who picks a date. Forever. If you want extras, you pay: a $3 streak shield, $5 to unmask anonymous bets, or $9 for a custom link. Your friends never pay. They're already paying for dinner."],
  ["Do my friends win money?", "No. Nobody wins money and no money changes hands between friends. They win something worse: the right to bring it up at every birthday for the rest of your life."],
  ["What counts as quitting?", "Miss two days in a row, or tap \"I quit\" like an adult. We don't check whether you actually ran. Your friends will."],
  ["What if I get sick or travel?", "Buy a $3 streak shield. It covers one missed day automatically, and your friends see you used it. Dignity costs extra."],
  ["What's Quitter's Day?", "The second Friday of January. In 2027 that's Jan 8. It's the day people are famous for giving up, and it's the most popular pick on most calendars."],
  ["Who can see my pool?", "Anyone with your link. You only show up on the public leaderboard if you leave that box checked when you start."],
  ["Can my friends bet anonymously?", "Yes. They show up as \"?\" on your calendar. You can pay $5 to see who's hiding. Spoiler: it's your cousin."],
  ["What happens on Feb 15?", "If you're still checking in, you made it. Every friend who bet against you was wrong, in writing, with a date on it."],
];

export default function Landing() {
  const [sel, setSel] = useState<string | null>("2027-01-09");
  return (
    <Shell title="Resolutions With Friends: your friends bet on the day you quit" cta={false}>
      <section className="q-hero">
        <div className="q-hero-copy">
          <p className="q-kicker">{nw("Everybody starts. Almost nobody finishes.")}</p>
          <h1 className="q-h1">{nw("Your friends bet on the day you quit.")}</h1>
          <p className="q-lede">{nw("It's a baby due-date pool for your New Year's resolution. Friends pick the day they think you'll crack. You check in once a day. Make it to Feb 15 and every one of them was wrong.")}</p>
          <Link href="/start" className="q-btn q-main">Start your pool</Link>
          <p className="q-fine">{nw("Free for you and everyone who bets. No account. 20 seconds.")}</p>
        </div>
        <figure className="q-hero-cal">
          <div className="q-demo-head">
            <p className="q-eyebrow">Example: Pep's resolution</p>
            <p className="q-demo-res">Run every day</p>
          </div>
          <Calendar start="2027-01-01" ends="2027-02-15" today="2027-01-11" bets={DEMO_BETS} days={DEMO_DAYS} diedOn="2027-01-09" selected={sel} onSelect={setSel} />
          <DayList d={sel} bets={DEMO_BETS} believers={DEMO_BETS.filter(b => !b.d)} />
          <figcaption>{nw("Eight days of running. Then a Saturday happened. Sam had Jan 9.")}</figcaption>
        </figure>
      </section>

      <ol className="q-how">
        <li><b>Say it out loud.</b> {nw("One resolution. Send the link to friends and followers.")}</li>
        <li><b>They pick a date.</b> {nw("Their names go on your calendar. Free, forever.")}</li>
        <li><b>You show up.</b> {nw("One tap a day. Miss two in a row and you're out.")}</li>
      </ol>

      <GroupChat />
      <Leaderboard />
      <Countdown />

      <section className="q-story">
        <h2 className="q-h2 big">{nw("Motivation lasts about a week. Your friends' memory lasts forever.")}</h2>
        <p>{nw("On January 1st you're a new person. By January 9th you're the old person with a new gym membership. Nobody needs another app that believes in them.")}</p>
        <p>{nw("You need a calendar with Sam's name on the day he's sure you'll fold. You need to see it every morning. And you need to check in one more time than he thinks you can.")}</p>
        <p className="q-story-end">{nw("Every check-in is one more day they're wrong.")}</p>
      </section>

      <Quitters />

      <section className="q-faq" aria-labelledby="faq-h">
        <h2 id="faq-h" className="q-h2">Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{nw(q)}</summary>
            <p>{nw(a)}</p>
          </details>
        ))}
      </section>

      <section className="q-final">
        <h2 className="q-h2 big">{nw("They already picked your date. Go ruin it.")}</h2>
        <Link href="/start" className="q-btn q-main">Start your pool</Link>
        <p className="q-fine">{nw("Free. No account. Your friends are waiting.")}</p>
      </section>
    </Shell>
  );
}

function GroupChat() {
  const msgs: [string, string, boolean?][] = [
    ["Pep", "New year. Running every day. Watch me.", true],
    ["Sam", "Jan 9. Writing it down."],
    ["Mia", "Generous. Jan 4."],
    ["Mom", "I believe in you sweetie"],
    ["Dev", "Mom doesn't count, she's biased"],
    ["Pep", "Screenshotting all of this.", true],
  ];
  return (
    <section className="q-chat-band">
      <div className="q-chat" aria-label="Example group chat">
        <p className="q-chat-title">The group chat, Dec 31</p>
        {msgs.map(([who, text, me], i) => (
          <div key={i} className={`q-msg ${me ? "me" : ""}`}>
            {!me && <Face name={who} size={26} />}
            <p><b>{who}</b>{text}</p>
          </div>
        ))}
      </div>
      <div className="q-chat-copy">
        <h2 className="q-h2 big">{nw("This conversation happens every year.")}</h2>
        <p className="q-lede">{nw("Now it gets a calendar, a scoreboard and a deadline. Your friends' trash talk goes on the record, with their names on the dates.")}</p>
        <Link href="/start" className="q-btn q-plain">Put them on the record</Link>
      </div>
    </section>
  );
}

const MEDAL = ["gold", "silver", "bronze"];

function Leaderboard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { api.leaderboard().then(r => setRows(Array.isArray(r) ? r : [])).catch(() => setRows([])); }, []);
  const example = rows !== null && rows.length < 5;
  const list = example ? EXAMPLE_ROWS : rows ?? [];
  return (
    <section className="q-board-sec" aria-labelledby="lb-h">
      <div className="q-board-head">
        <h2 id="lb-h" className="q-h2">{nw("Top 100 resolutions still standing")}{example && <span className="q-ex-tag">Example</span>}</h2>
        <p className="q-dim">{example ? nw("Example rows. The real leaderboard goes live Jan 1, ranked by days kept.") : nw("Ranked by days kept. Every person on this list has friends betting against them.")}</p>
      </div>
      <div className="q-table-wrap">
        <table className="q-table">
          <thead>
            <tr><th className="r">#</th><th>Resolution</th><th>Person</th><th className="n">Days kept</th><th className="n hide-s">Betting against</th><th className="n hide-s">Most-picked quit day</th></tr>
          </thead>
          <tbody>
            {list.map((r, i) => {
              const href = example ? undefined : `/${r.handle ?? `p/${r.slug}`}`;
              return (
                <tr key={r.slug}>
                  <td className="r">{i < 3 ? <span className={`q-medal ${MEDAL[i]}`}>{i + 1}</span> : i + 1}</td>
                  <td>
                    <span className="q-res-name">{href ? <a href={href}>{r.resolution}</a> : r.resolution}</span>
                    {r.at_risk && <span className="q-badge">Missed yesterday</span>}
                  </td>
                  <td><span className="q-person"><Face name={r.name} x={r.x} size={24} /><span>{r.name}{r.x && <span className="q-dim"> @{r.x}</span>}</span></span></td>
                  <td className="n"><b>{r.kept}</b></td>
                  <td className="n hide-s">{r.against}</td>
                  <td className="n hide-s">{r.median ? fmt(r.median) : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="q-row"><Link href="/start" className="q-btn q-main">Get on this list</Link></div>
    </section>
  );
}

function Countdown() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => { setToday(new Date().toLocaleDateString("en-CA")); }, []);
  const left = today ? diff(QUITTERS_DAY, today) : null;
  return (
    <section className="q-qday">
      <div className="q-qday-date" aria-hidden="true"><span>Fri</span><b>Jan 8</b><span>2027</span></div>
      <div>
        <p className="q-kicker">Quitter's Day</p>
        <h2 className="q-h2 big">{left !== null && left > 0 ? nw(`${left} days until the most popular day to give up.`) : left === 0 ? nw("It's today. Hold the line.") : nw("You survived Quitter's Day. Most calendars didn't.")}</h2>
        <p>{nw("The second Friday of January. Half your friends will pick it for you. Be the reason they lose.")}</p>
      </div>
    </section>
  );
}

function Quitters() {
  const [wall, setWall] = useState<Wall | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => api.wall().then(w => live && setWall(w)).catch(() => undefined);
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
          {quittersDay ? "It's Quitter's Day. " : ""}<b>{s.died_today.toLocaleString()}</b> {s.died_today === 1 ? "person has" : "people have"} quit today.
        </p>
      )}
      <h2 id="wall-h" className="q-h2">The Quitters</h2>
      <p className="q-dim">{nw("They had a dream. Then they had a Tuesday. Newest first, updated live.")}</p>
      {wall && !wall.dead.length && <p className="q-empty">{nw("Nobody yet. The season starts Jan 1. Somebody's going to be first.")}</p>}
      {wall && wall.dead.length > 0 && (
        <ul className="q-quit-list">
          {wall.dead.map(g => (
            <li key={g.slug}>
              <span className="q-quit-res">{g.resolution}</span>
              <span>{g.name}</span>
              <span className="q-dim">{g.days_alive} {g.days_alive === 1 ? "day" : "days"} · quit {fmt(g.died_on)}{g.closest === 0 ? " · a friend called the exact day" : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
