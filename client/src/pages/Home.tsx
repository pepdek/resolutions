import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { mine } from "@/lib/me";
import PledgeForm from "@/PledgeForm";
import { Board, Page } from "@/ui";

export default function Home() {
  const wall = trpc.wall.useQuery();
  const slug = mine();
  const real = wall.data?.filter(r => !r.isExample && r.ending !== "buried").slice(0, 8) ?? [];
  const ideas = wall.data?.filter(r => r.isExample).slice(0, 6) ?? [];
  return <Page title="Resolutions With Friends" wide>
    <section className="hero">
      <div className="pitch">
        <h1>One resolution. Two good friends.</h1>
        <p>Say what you will do and what you will trade for it. Your friends help you stick with it.</p>
      </div>
      {slug ? <div className="slip">
        <p>Yours is locked in.</p>
        <Link href={`/r/${slug}`} className="button primary">Go to yours</Link>
      </div> : <PledgeForm />}
    </section>
    {real.length > 0 && <section className="board">
      <h2>On the wall</h2>
      <Board rows={real} />
      <Link href="/wall" className="button">See the whole wall</Link>
    </section>}
    {ideas.length > 0 && <section className="board">
      <h2>Ideas to steal</h2>
      <Board rows={ideas} />
      <Link href="/wall" className="button">More ideas</Link>
    </section>}
    <section className="calendar">
      <h2>Then what</h2>
      <dl>
        <dt>Today</dt><dd>Your two friends see your trade. If they think you can do better, they will say so.</dd>
        <dt>Every week</dt><dd>You say how it went. Yes, not this week, or an excuse your friends vote on.</dd>
        <dt>January 8</dt><dd>Quitter’s Day. Recommit, shrink it, or bury it under a headstone. There are no replacements.</dd>
      </dl>
    </section>
  </Page>;
}
