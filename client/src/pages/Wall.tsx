import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Board, Page, Problem } from "@/ui";

export default function Wall() {
  const wall = trpc.wall.useQuery(undefined, { refetchInterval: 30_000 });
  return <Page title="The wall" wide>
    <h1>The wall</h1>
    <p>What people are working on. Open one to give it a free nod.</p>
    <Problem error={wall.error} />
    {wall.isLoading && <p>Loading the wall…</p>}
    {wall.data && (wall.data.some(r => !r.isExample)
      ? <section className="board"><Board rows={wall.data.filter(r => !r.isExample)} /></section>
      : <p>Nobody is up yet. <Link href="/make">Be the first.</Link></p>)}
    {wall.data && <section className="board">
      <h2>Ideas to steal</h2>
      <Board rows={wall.data.filter(r => r.isExample)} />
    </section>}
  </Page>;
}
