import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { mine } from "@/lib/me";
import PledgeForm from "@/PledgeForm";
import { Board, Page } from "@/ui";

export default function Home() {
  const wall = trpc.wall.useQuery();
  const slug = mine();
  const open = wall.data?.filter(r => r.ending !== "buried") ?? [];
  const real = open.filter(r => !r.isExample);
  // Real people first, then examples to fill out the board.
  const shown = [...real, ...open.filter(r => r.isExample)].slice(0, 9);
  return <Page title="Resolutions With Friends" wide>
    <section className="hero">
      <div className="pitch">
        <h1>One resolution. Name the price.</h1>
        <p>Say what you will do and what you are giving up for it. Then two friends get to call BS.</p>
      </div>
      {slug ? <div className="slip">
        <p>Yours is locked in.</p>
        <Link href={`/r/${slug}`} className="button primary">Go to yours</Link>
      </div> : <PledgeForm />}
    </section>
    {shown.length > 0 && <section className="board">
      <h2>{real.length ? "What people are giving up" : "Examples to steal"}</h2>
      <Board rows={shown} />
      <Link href="/wall" className="button">See the whole wall</Link>
    </section>}
    <section className="calendar">
      <h2>Then what</h2>
      <dl>
        <dt>Today</dt><dd>Your two witnesses read the price. If it sounds like nothing, they call it and you write a better one.</dd>
        <dt>Every week</dt><dd>You say whether you paid. Yes, no, or an excuse, and they vote on the excuse.</dd>
        <dt>January 8</dt><dd>Quitter’s Day. Recommit, shrink it, or bury it under a headstone. There are no replacements.</dd>
      </dl>
    </section>
  </Page>;
}
