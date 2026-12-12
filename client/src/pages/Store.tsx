import { Link } from "wouter";
import { ITEMS, PACKS, SEASON_PASS, cheersLabel, dollars, type Item, type Pack } from "../../../shared/rules";
import { trpc } from "@/lib/trpc";
import { mine, walletKey } from "@/lib/me";
import { Page, Problem } from "@/ui";

export default function Store() {
  const utils = trpc.useUtils();
  const meta = trpc.meta.useQuery();
  const wallet = trpc.wallet.useQuery({ walletKey: walletKey() }, { refetchInterval: 5000 });
  const buy = trpc.buyCheers.useMutation({ onSuccess: r => { if (r.url) location.href = r.url; else utils.wallet.invalidate(); } });
  const closed = meta.data?.payments === "off";
  const slug = mine();
  return <Page title="Store">
    <h1>The store</h1>
    <p>Cheers are for sending your friends a little something while they stick with it.</p>
    <p className="count">You have {cheersLabel(wallet.data?.balance ?? 0)}</p>
    {closed && <p><strong>The store opens soon.</strong> Nothing can be bought yet.</p>}
    {meta.data?.payments === "demo" && <p className="note">Test mode. Nothing is charged.</p>}
    <ul className="shelf">{(Object.keys(PACKS) as Pack[]).map(pack => <li key={pack}>
      <h2>{PACKS[pack].label}</h2>
      <p>{cheersLabel(PACKS[pack].cheers)}</p>
      <button className="primary" disabled={closed || buy.isPending} onClick={() => buy.mutate({ walletKey: walletKey(), pack })}>{dollars(PACKS[pack].cents)}</button>
    </li>)}</ul>
    <Problem error={buy.error} />
    <section>
      <h2>What Cheers send</h2>
      <dl>{(Object.keys(ITEMS) as Item[]).map(item => <div key={item}>
        <dt>{ITEMS[item].label}, {cheersLabel(ITEMS[item].cheers)}</dt><dd>{ITEMS[item].blurb}</dd>
      </div>)}</dl>
      <p>Open a friend’s page from <Link href="/wall">the wall</Link> or their link to send one.</p>
    </section>
    <section>
      <h2>{SEASON_PASS.label}, {dollars(SEASON_PASS.cents)}</h2>
      <p>{SEASON_PASS.blurb}</p>
      <p>{slug ? <Link href={`/r/${slug}`}>Buy it from your resolution page</Link> : <Link href="/make">Make your resolution first</Link>}</p>
    </section>
    <p className="note">Cheers live in this browser. Clearing its data loses them.</p>
  </Page>;
}
