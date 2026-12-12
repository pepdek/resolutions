import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Page, Problem } from "@/ui";
import { WallList } from "./Home";

export default function Wall() {
  const wall = trpc.wall.useQuery(undefined, { refetchInterval: 30_000 });
  return <Page title="The wall">
    <h1>The wall</h1>
    <p>Every public resolution, ranked by hits. Open one to give it a free nod. Entries marked Example are made up to show how it works, and you can steal them.</p>
    <Problem error={wall.error} />
    {wall.isLoading && <p>Loading the wall…</p>}
    {wall.data?.length === 0 && <p>Nobody has put a price up yet. <Link href="/make">Be the first.</Link></p>}
    {wall.data && <WallList rows={wall.data} />}
  </Page>;
}
