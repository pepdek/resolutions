import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { mine } from "@/lib/me";
import { Given, Page } from "@/ui";

export default function Home() {
  const wall = trpc.wall.useQuery();
  const slug = mine();
  const open = wall.data?.filter(r => r.ending !== "buried") ?? [];
  const real = open.filter(r => !r.isExample);
  const paying = real.length ? real : open;
  return <Page title="Resolutions With Friends" wide>
    <section className="hero">
      <h1>You get one resolution. What will it cost you?</h1>
      <div>
        <p>Name the thing, name what you give up for it, and hand two friends the right to call BS.</p>
        <p className="example">“I will run three mornings a week. I am giving up <Given>Saturday sleep-ins</Given>.”</p>
        <Link href={slug ? `/r/${slug}` : "/make"} className="button primary">{slug ? "Go to yours" : "Make yours"}</Link>
        <p className="note">Free. No account.</p>
      </div>
    </section>
    <section className="how">
      <h2>How it goes</h2>
      <p><strong>Your two witnesses</strong> read the price first. If it sounds like nothing, they call it and you write a better one.</p>
      <p><strong>Once a week</strong> you say whether you paid it. Yes, no, or an excuse. They vote on the excuse.</p>
      <p><strong>On Quitter’s Day, January 8,</strong> you recommit, shrink it, or bury it with a headstone everyone can see. There are no replacements.</p>
    </section>
    {paying.length > 0 && <section>
      <h2>{real.length ? "Paying up right now" : "Examples to steal"}</h2>
      <WallList rows={paying.slice(0, 5)} />
      <p><Link href="/wall">See the whole wall</Link></p>
    </section>}
  </Page>;
}

export type WallRow = { slug: string; name: string; goal: string; price: string; hitCount: number; ending: string | null; isExample: boolean };
export function WallList({ rows }: { rows: WallRow[] }) {
  return <ul className="wall">{rows.map(r => <li key={r.slug}>
    <Link href={`/r/${r.slug}`}>
      <span className="goal">{r.isExample ? "Example: I will" : `${r.name}${r.ending === "buried" ? " buried:" : " will"}`} {r.goal}</span>
      <span>Giving up <Given>{r.price}</Given></span>
      {!r.isExample && <span className="count">{r.hitCount} {r.hitCount === 1 ? "hit" : "hits"}</span>}
    </Link>
  </li>)}</ul>;
}
