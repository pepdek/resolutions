import { Link } from "wouter";
import { Shell } from "./Shell";

const STEPS: [string, string][] = [
  ["Declare it.", "One resolution. Out loud. To people who know exactly how this usually goes."],
  ["Let them bet.", "Your friends pick the day you quit. Every bet is sealed. You see the odds, not the names."],
  ["Stay alive.", "One tap a day proves you've still got a pulse. Miss two days in a row and you're dead. No appeals. No resurrections."],
  ["Bury the doubters.", "Make it to February 15 and every friend who bet against you is wrong forever. Die, and whoever called it gets bragging rights for life."],
];

export default function Landing() {
  return (
    <Shell title="Resolutions With Friends: the resolution death pool">
      <section className="q-hero">
        <p className="q-kicker">The resolution death pool · Season 2027</p>
        <h1 className="q-h1">Your resolution is going to die.</h1>
        <p className="q-lede">Your friends are betting on when. Post one resolution. They secretly pick its death date. Check in every day to stay alive. Make it to February 15 and every last doubter loses.</p>
        <div className="q-row">
          <Link href="/start" className="q-btn q-main">Start my death pool</Link>
          <a href="#how" className="q-btn q-ghost">How it dies</a>
        </div>
        <div className="q-sample">
          <p className="q-kicker red">Live odds · sample</p>
          <p className="q-sample-res">“Run every single day.”</p>
          <p className="q-sample-line">4 friends think I'm done by Jan 14.</p>
          <p className="q-dim">Day 6 · 🔥 6-day streak · 1 believer</p>
        </div>
      </section>

      <section id="how" className="q-block">
        <h2 className="q-h2">How it dies</h2>
        <ol className="q-steps">
          {STEPS.map(([h, b], i) => (
            <li key={h}><span className="q-num">{String(i + 1).padStart(2, "0")}</span><div><h3>{h}</h3><p>{b}</p></div></li>
          ))}
        </ol>
      </section>

      <section className="q-block q-split">
        <div>
          <p className="q-kicker red">Jan 8, 2027</p>
          <h2 className="q-h2">Quitter's Day.</h2>
          <p>The second Friday of January. The day the gym empties out and the kale goes bad. Your friends know about it. Some of them have already circled it.</p>
        </div>
        <div>
          <p className="q-kicker">$5. Once.</p>
          <h2 className="q-h2">Find out who buried you early.</h2>
          <p>Bets are sealed. You can unseal every name for five dollars. Friendships have ended over less. That's not our problem.</p>
        </div>
      </section>

      <section className="q-block">
        <h2 className="q-h2">Day 1 is easy.</h2>
        <p className="q-lede">Day 9 is where they bury you. Nobody needs a motivational poster. You need twelve people who'd love to watch you fail, and one button that says you didn't.</p>
        <Link href="/start" className="q-btn q-main">Open the betting</Link>
      </section>
    </Shell>
  );
}
