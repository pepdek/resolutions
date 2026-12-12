import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Board, Page, Problem } from "@/ui";

export default function Wall() {
  const wall = trpc.wall.useQuery(undefined, { refetchInterval: 30_000 });
  return <Page title="The wall" wide>
    <h1>The wall</h1>
    <p>What people are giving up, most hits first. Open one to give it a free nod. Entries marked Example are made up, and you can steal them.</p>
    <Problem error={wall.error} />
    {wall.isLoading && <p>Loading the wall…</p>}
    {wall.data?.length === 0 && <p>Nobody has put a price up yet. <Link href="/make">Be the first.</Link></p>}
    {wall.data && <section className="board"><Board rows={wall.data} /></section>}
  </Page>;
}
