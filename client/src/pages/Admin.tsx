import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Page, Problem } from "@/ui";

/** Open as /admin#YOUR_ADMIN_KEY. The part after # never reaches server logs. */
export default function Admin() {
  const [adminKey, setKey] = useState(() => location.hash.slice(1));
  const list = trpc.adminList.useMutation();
  const hide = trpc.adminHide.useMutation({ onSuccess: () => list.mutate({ adminKey }) });
  const stats = trpc.stats.useMutation();
  const show = (v: number | null, percent?: boolean) => v === null ? "no data yet" : percent ? `${Math.round(v * 100)}%` : v;
  return <Page title="Take down">
    <h1>Take down</h1>
    <form onSubmit={e => { e.preventDefault(); list.mutate({ adminKey }); stats.mutate({ adminKey }); }}>
      <label>Admin key<input type="password" required value={adminKey} onChange={e => setKey(e.target.value)} /></label>
      <button className="primary" disabled={list.isPending}>Show entries</button>
    </form>
    <Problem error={list.error ?? hide.error} />
    {stats.data?.map(s => <section key={s.group}>
      <h2>{s.group}</h2>
      <p>{s.pages} {s.pages === 1 ? "page" : "pages"}. Shares per maker: {show(s.sharesPerMaker)}. Notes per page: {show(s.notesPerPage)}. Visitors who make one: {show(s.visitorsWhoMake, true)}. Back in week two: {show(s.weekTwoReturn, true)}.</p>
    </section>)}
    <ul>{list.data?.map(r => <li key={r.slug}>
      <p><Link href={`/r/${r.slug}`}>{r.name}</Link>: {r.goal}. Trading in {r.price}.{r.hidden && <strong> Hidden.</strong>}</p>
      <button disabled={hide.isPending} onClick={() => hide.mutate({ adminKey, slug: r.slug, hidden: !r.hidden })}>{r.hidden ? "Show again" : "Hide"}</button>
    </li>)}</ul>
  </Page>;
}
