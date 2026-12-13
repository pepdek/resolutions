import { useEffect, useState } from "react";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../server/routers";
import { Link, useParams } from "wouter";
import { CHECKIN_DELAY, DAY, FOUNDER, ITEMS, SEASON_PASS, bare, noteSlots, cheersLabel, dollars, type Item } from "../../../shared/rules";
import { googleLink, type Role } from "../../../shared/calendar";
import { trpc } from "@/lib/trpc";
import { browserKey, mine, ownerToken, saveOwner, walletKey, witnessToken } from "@/lib/me";
import { drawCard, drawStory, type CardData } from "@/lib/card";
import { cameFrom } from "@/lib/grow";
import { MakeYours, Notes } from "@/Notes";
import { CopyButton, Given, Page, Problem } from "@/ui";

/** An owner link carries #key=… so the pact can be opened on a second device. */
function claimOwnerKey(slug: string) {
  const match = location.hash.match(/^#key=([a-f0-9]{48})$/);
  if (!match) return;
  saveOwner(slug, match[1]);
  history.replaceState(null, "", location.pathname);
}

const HIT_TEXT: Record<string, string> = { clap: "sent a slow clap", horn: "blew an AIR HORN", roast: "roasted" };
const date = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "America/Los_Angeles" });

export default function Pact() {
  const { slug = "" } = useParams();
  useState(() => claimOwnerKey(slug));
  const who = { ownerToken: ownerToken(slug), witnessToken: witnessToken(slug) };
  const pact = trpc.get.useQuery({ slug, ...who, nodKey: browserKey() }, { refetchInterval: 15_000, retry: (n, e) => e.data?.code !== "NOT_FOUND" && n < 2 });
  const meta = trpc.meta.useQuery();
  const utils = trpc.useUtils();
  const done = { onSuccess: () => utils.get.invalidate() };

  const nod = trpc.nod.useMutation(done);
  const removeHit = trpc.removeHit.useMutation(done);
  const sending = trpc.send.useMutation({ onSuccess: () => { utils.get.invalidate(); utils.wallet.invalidate(); } });
  const pass = trpc.buyPass.useMutation({ onSuccess: r => { if (r.url) location.href = r.url; else utils.get.invalidate(); } });
  const wallet = trpc.wallet.useQuery({ walletKey: walletKey() });
  const report = trpc.report.useMutation(done);

  const track = trpc.track.useMutation();
  const role = pact.data?.role;
  useEffect(() => { if (role) track.mutate({ slug, browserKey: browserKey(), kind: role === "owner" ? "open" : "visit" }); }, [slug, role]); // eslint-disable-line react-hooks/exhaustive-deps

  const p = pact.data, m = meta.data;
  if (!p || !m) return <Page title="Resolution">
    <Problem error={pact.error ?? meta.error} />
    {!pact.error && !meta.error && <p>Loading…</p>}
  </Page>;

  if (p.isExample) return <Page title={`Idea: ${p.goal}`}>
    <section className="pledge">
      <h1>I will {p.goal}.</h1>
      <p className="cost">Trading in <Given>{p.price}</Given></p>
    </section>
    <p>This is an idea to borrow, not a real person.</p>
    <Link className="button primary" href={`/make#${new URLSearchParams({ goal: p.goal, price: p.price }).toString().replaceAll("+", "%20")}`}>Steal this one</Link>
  </Page>;

  const owner = p.role === "owner", witness = p.role === "witness";
  const buried = p.ending === "buried";
  const inGroup = owner || witness;
  const now = Date.now();
  const onSale = m.payments !== "off" || (p.hasPass && inGroup);
  const canMake = !mine();
  const gave = p.nodded || !!p.myTake || p.role === "witness";
  const send = (item: Item, extra: { note?: string; weekId?: number } = {}) =>
    sending.mutate({ slug, item, walletKey: walletKey(), ...who, ...extra, fromName: p.witnesses.find(w => w.id === p.myWitnessId)?.name ?? (owner ? p.name : undefined) });
  const cost = (item: Item) => (p.hasPass && inGroup ? "free" : cheersLabel(ITEMS[item].cheers));

  return <Page title={`${p.name}: ${p.goal}`}>
    {buried ? <section className="grave">
      <p>Here lies</p>
      <h1>{p.name}’s resolution</h1>
      <p className="goal">{p.goal}</p>
      {p.epitaph && <p className="epitaph">“{p.epitaph}”</p>}
    </section> : <section className="pledge">
      <p className="number">{p.founder ? <><mark className="gold">Resolution #{p.number} of 2027</mark> Founding member</> : <>Resolution #{p.number} of 2027</>}</p>
      <h1>{p.name} will {bare(p.goal)}.</h1>
      <p className="cost">Trading in <Given>{bare(p.price)}</Given></p>
      {p.ending === "recommitted" && <p><strong>Recommitted on Quitter’s Day.</strong></p>}
      {p.ending === "shrunk" && <p><strong>Shrunk on Quitter’s Day.</strong> The first version was “{p.firstGoal}”.</p>}
    </section>}

    <div className="row">
      {p.hitCount > 0 && <p className="count">{p.hitCount} {p.hitCount === 1 ? "hit" : "hits"}</p>}
      {!owner && <button disabled={p.nodded || nod.isPending} onClick={() => nod.mutate({ slug, nodKey: browserKey() })}>{p.nodded ? "Nodded" : "Give a free nod"}</button>}
      <ShareCard data={p} />
      <span onClick={() => track.mutate({ slug, browserKey: browserKey(), kind: "share" })}><CopyButton text={`${location.origin}/r/${slug}`} label="Copy link" /></span>
    </div>
    {!owner && canMake && gave && !p.notes.some(n => n.mine) && <MakeYours p={p} said="Nice one." />}

    {owner && !buried && <Tell p={p} />}
    {owner && !buried && <Notes p={p} m={m} ownerToken={who.ownerToken} canMake={false} />}
    {owner && !buried && m.payments !== "off" && <Founder p={p} demo={m.payments === "demo"} />}
    {!buried && now < m.start && <Countdown p={p} days={Math.ceil((m.start - now) / DAY)} owner={owner} />}

    {inGroup && !buried && now < m.end && <Reminders role={owner ? "owner" : "witness"} name={p.name} slug={slug} m={m} />}
    {owner && <Owner p={p} m={m} token={who.ownerToken!} />}
    {witness && !buried && <Bs slug={slug} token={who.witnessToken!} mine={p.witnesses.find(w => w.id === p.myWitnessId)?.bs ?? null} />}

    {!buried && !owner && <Notes p={p} m={m} ownerToken={who.ownerToken} canMake={canMake} />}

    <section>
      <h2>Friends on this one</h2>
      {p.witnesses.length === 0 && <p>No friends on board yet.</p>}
      <ul>{p.witnesses.map(w => <li key={w.id}>
        <strong>{w.name}</strong>{w.bs ? <span className="bs"> says: {w.bs}</span> : " is in your corner."}
        {owner && <Remove slug={slug} token={who.ownerToken!} id={w.id} name={w.name} />}
      </li>)}
        {!buried && Array.from({ length: 2 - p.witnesses.length }, (_, i) => <li key={`open${i}`} className="seat">Open seat</li>)}</ul>
    </section>

    {p.weeks.length > 0 && <section>
      <h2>The record</h2>
      <ul>{p.weeks.map(w => <li key={w.id}>
        <p><strong>Week of {date(m.start + w.week * 7 * DAY)}.</strong> {w.answer === "yes" ? "Made it." : w.answer === "no" ? "Missed it." : <>Excuse: “{w.excuse}”</>}</p>
        {w.verdict && <p>{w.vetoed ? "A friend gave a free pass." : w.verdict === "accepted" ? "Excuse accepted." : w.verdict === "rejected" ? "Excuse rejected." : "Waiting on your friends."}</p>}
        {witness && w.verdict === "open" && w.myVote === null && <Vote slug={slug} token={who.witnessToken!} weekId={w.id} />}
        {inGroup && w.verdict === "rejected" && onSale && <button disabled={sending.isPending} onClick={() => send("veto", { weekId: w.id })}>Give a free pass ({cost("veto")})</button>}
      </li>)}</ul>
    </section>}

    {(p.hits.length > 0 || onSale) && <section>
      <h2>Hits</h2>
      {onSale && <>
        <div className="row">
          {(["clap", "horn"] as const).map(item => <button key={item} disabled={sending.isPending} onClick={() => send(item)}>{ITEMS[item].label} ({cost(item)})</button>)}
        </div>
        {inGroup && <Roast cost={cost("roast")} busy={sending.isPending} send={note => send("roast", { note })} />}
        {inGroup && !p.hasPass && <div className="pass">
          <p>{SEASON_PASS.blurb}</p>
          <button disabled={pass.isPending} onClick={() => pass.mutate({ slug, ...who })}>Buy the season pass ({dollars(SEASON_PASS.cents)})</button>
        </div>}
        {p.hasPass && <p>This group has a season pass.</p>}
        {m.payments === "demo" && <p className="note">Test mode. Nothing is charged.</p>}
      </>}
      {!p.hasPass && <p>You have {cheersLabel(wallet.data?.balance ?? 0)}. <Link href="/store">Get more in the store</Link></p>}
      <Problem error={sending.error ?? pass.error} />
      <ul>{p.hits.map(h => <li key={h.id} className={h.kind === "horn" ? "horn" : undefined}>
        {h.fromName} {HIT_TEXT[h.kind]}{h.note ? <>: “{h.note}”</> : "."}
        {owner && h.kind === "roast" && <> <button className="quiet" onClick={() => removeHit.mutate({ slug, ownerToken: who.ownerToken!, hitId: h.id })}>Delete</button></>}
      </li>)}</ul>
    </section>}

    {!owner && <p>
      {report.isSuccess ? "Reported." : <button className="quiet" onClick={() => report.mutate({ slug })}>Report this page</button>}
    </p>}
  </Page>;
}

type Data = inferRouterOutputs<AppRouter>["get"];
type Meta = inferRouterOutputs<AppRouter>["meta"];

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** The moment to get the word out: what friends will see, and the message already written. */
function Tell({ p }: { p: Data }) {
  const [fresh] = useState(() => { try { return sessionStorage.getItem("rwf.fresh") === p.slug; } catch { return false; } });
  const page = `${location.origin}/r/${p.slug}`;
  const needsFriends = p.witnesses.length < 2;
  const invite = needsFriends ? `${location.origin}/join/${p.slug}#${p.inviteCode}` : page;
  const track = trpc.track.useMutation();
  const shared = () => track.mutate({ slug: p.slug, browserKey: browserKey(), kind: "share" });
  const from = cameFrom();
  const back = fresh && from && from.slug !== p.slug ? from : undefined;
  const words = `I’m going to ${lower(bare(p.goal))} in 2027 and trading in ${lower(bare(p.price))}.`;
  const post = `https://twitter.com/intent/tweet?${new URLSearchParams({ text: `${words} What would you trade?`, url: page })}`;
  const sms = `sms:?&body=${encodeURIComponent(`${back ? "I made mine. Leave me a note back. " : ""}${words} ${needsFriends ? "Be one of my two friends on it" : "Come cheer me on"}: ${invite}`)}`;
  const coded = `Can’t open the link? Go to resolutionswithfriends.com/code and type ${p.code}.`;
  return <section className="panel">
    <h2>{back ? `Now send it back to ${back.name}.` : fresh ? "Locked in. Now tell someone." : needsFriends ? "Invite two friends" : "Tell people"}</h2>
    <img className="preview" src={`/og/${p.slug}.png?v=${p.price.length}-${p.goal.length}-${Number(p.founder)}`} width={1200} height={630} alt={`Preview of your link: ${words}`} />
    <div className="row">
      <a className="button primary" href={sms} onClick={shared}>{back ? `Text ${back.name}` : "Text a friend"}</a>
      <a className="button" href={post} onClick={shared} target="_blank" rel="noreferrer">Post on X</a>
      <span onClick={shared}><CopyButton text={invite} label={needsFriends ? "Copy invite link" : "Copy link"} /></span>
    </div>
    {p.code && <>
      <p>Posting a story, or does the app block links? Your code is <strong className="code">{p.code}</strong>.</p>
      <div className="row" onClick={shared}>
        <StoryButton data={p} />
        <CopyButton text={coded} label="Copy code message" />
      </div>
    </>}
  </section>;
}

const TAKES = { fair: "Fair trade", easy: "Too easy", doomed: "No way you last" } as const;

/** Something to do before January: one tap on the trade. */
function Countdown({ p, days, owner }: { p: Data; days: number; owner: boolean }) {
  const utils = trpc.useUtils();
  const take = trpc.take.useMutation({ onSuccess: () => utils.get.invalidate() });
  const total = p.takes.fair + p.takes.easy + p.takes.doomed;
  const voting = !owner && !p.myTake;
  return <section className="countdown">
    <h2>Starts in {days} {days === 1 ? "day" : "days"}</h2>
    {voting && <>
      <p>What do you think of {p.name}’s trade?</p>
      <div className="row">{(Object.keys(TAKES) as (keyof typeof TAKES)[]).map(k =>
        <button key={k} disabled={take.isPending} onClick={() => take.mutate({ slug: p.slug, browserKey: browserKey(), take: k })}>{TAKES[k]}</button>)}</div>
    </>}
    {!voting && (total === 0 ? <p>No verdicts on the trade yet.</p> : <ul>{(Object.keys(TAKES) as (keyof typeof TAKES)[]).filter(k => p.takes[k]).map(k =>
      <li key={k}><strong>{p.takes[k]}</strong> said “{TAKES[k]}”</li>)}</ul>)}
    <Problem error={take.error} />
  </section>;
}

/** The one upgrade, offered to the owner right under the share step. */
function Founder({ p, demo }: { p: Data; demo: boolean }) {
  const utils = trpc.useUtils();
  const buy = trpc.buyFounder.useMutation({ onSuccess: r => { if (r.url) location.href = r.url; else utils.get.invalidate(); } });
  if (p.founder) {
    if (p.pinnedUntil < Date.now()) return null;
    const until = new Date(p.pinnedUntil).toLocaleDateString("en-US", { month: "long", day: "numeric" });
    return <p>{p.isPublic ? `Pinned to the top of the wall until ${until}.` : `Your pin runs until ${until}. Turn on the public wall to show it.`}</p>;
  }
  return <section className="founder">
    <h2>Be a founding member</h2>
    <p>Your number turns <mark className="gold">gold</mark> on your page and your cards, and you sit at the top of the wall for {FOUNDER.pinDays} days, marked as a paid pin. Paid once.</p>
    <button disabled={buy.isPending} onClick={() => buy.mutate({ slug: p.slug, ownerToken: ownerToken(p.slug)! })}>Become a founding member ({dollars(FOUNDER.cents)})</button>
    {demo && <p className="note">Test mode. Nothing is charged.</p>}
    <Problem error={buy.error} />
  </section>;
}

function StoryButton({ data }: { data: Data }) {
  const meta = trpc.meta.useQuery();
  const [failed, setFailed] = useState(false);
  return <>
    <button onClick={async () => {
      setFailed(false);
      try {
        const slots = Array.from({ length: meta.data ? noteSlots(meta.data) : 6 }, (_, i) => data.notes.some(n => n.slot === i));
        const file = new File([await drawStory({ ...data, code: data.code!, slots })], "story.png", { type: "image/png" });
        if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else {
          const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
      } catch (e) { if ((e as Error).name !== "AbortError") setFailed(true); }
    }}>Story picture</button>
    {failed && <span className="problem" role="alert">The picture could not be made. Copy the code message instead.</span>}
  </>;
}

function ShareCard({ data }: { data: CardData }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return <>
    <button disabled={busy} onClick={async () => {
      setBusy(true); setFailed(false);
      try {
        const file = new File([await drawCard(data)], "resolution.png", { type: "image/png" });
        if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], url: location.href });
        else {
          const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
      } catch (e) { if ((e as Error).name !== "AbortError") setFailed(true); }
      setBusy(false);
    }}>{busy ? "Drawing…" : data.ending === "buried" ? "Share the headstone" : "Share card"}</button>
    {failed && <span className="problem" role="alert">The card could not be made. Copy the link instead.</span>}
  </>;
}

function Owner({ p, m, token }: { p: Data; m: Meta; token: string }) {
  const utils = trpc.useUtils();
  const done = { onSuccess: () => utils.get.invalidate() };
  const checkIn = trpc.checkIn.useMutation(done);
  const rewrite = trpc.rewritePrice.useMutation(done);
  const end = trpc.end.useMutation(done);
  const visibility = trpc.setPublic.useMutation(done);
  const [excuse, setExcuse] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [choice, setChoice] = useState<"shrunk" | "buried" | null>(null);
  const [goal, setGoal] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [epitaph, setEpitaph] = useState("");
  const buried = p.ending === "buried";
  const called = p.witnesses.some(w => w.bs);
  const quitOpen = Date.now() >= m.quitDay;
  const answer = (a: "yes" | "no" | "excuse") => checkIn.mutate({ slug: p.slug, ownerToken: token, answer: a, excuse: excuse ?? undefined });

  return <>
    {!buried && called && <section className="panel">
      <h2>A friend thinks you can do better</h2>
      <form onSubmit={e => { e.preventDefault(); rewrite.mutate({ slug: p.slug, ownerToken: token, price }); }}>
        <label>A trade you will really feel<input required maxLength={100} value={price} onChange={e => setPrice(e.target.value)} /></label>
        <Problem error={rewrite.error} />
        <button className="primary" disabled={rewrite.isPending}>Update my trade</button>
      </form>
    </section>}

    {!buried && <section className="panel">
      <h2>Did you make your trade this week?</h2>
      {p.currentWeek === null ? <p>{Date.now() < m.start + CHECKIN_DELAY ? `The first check-in opens ${date(m.start + CHECKIN_DELAY)}.` : "The season is over."}</p>
        : p.answeredThisWeek ? <p>Answered. Next one opens {date(m.start + CHECKIN_DELAY + (p.currentWeek + 1) * 7 * DAY)}.</p>
        : <>
          <div className="row">
            <button className="primary" disabled={checkIn.isPending} onClick={() => answer("yes")}>Yes, I did</button>
            <button disabled={checkIn.isPending} onClick={() => answer("no")}>Not this week</button>
            <button aria-expanded={excuse !== null} onClick={() => setExcuse(excuse ?? "")}>I have an excuse</button>
          </div>
          {excuse !== null && <form onSubmit={e => { e.preventDefault(); answer("excuse"); }}>
            <label>The excuse<input required maxLength={200} value={excuse} onChange={e => setExcuse(e.target.value)} /></label>
            <button disabled={checkIn.isPending}>Put it to a vote</button>
          </form>}
        </>}
      <Problem error={checkIn.error} />
    </section>}

    {!buried && quitOpen && !p.ending && <section className="panel">
      <h2>Quitter’s Day. Choose.</h2>
      <div className="row">
        <button className="primary" disabled={end.isPending} onClick={() => end.mutate({ slug: p.slug, ownerToken: token, choice: "recommitted" })}>Recommit</button>
        <button aria-expanded={choice === "shrunk"} onClick={() => setChoice("shrunk")}>Shrink it</button>
        <button aria-expanded={choice === "buried"} onClick={() => setChoice("buried")}>Bury it</button>
      </div>
    </section>}
    {!buried && (choice === "shrunk" && quitOpen && !p.ending) && <form className="panel" onSubmit={e => { e.preventDefault(); end.mutate({ slug: p.slug, ownerToken: token, choice: "shrunk", goal, price: newPrice }); }}>
      <label>The smaller version. I will<input required maxLength={100} value={goal} onChange={e => setGoal(e.target.value)} /></label>
      <label>I will trade in<input required maxLength={100} value={newPrice} onChange={e => setNewPrice(e.target.value)} /></label>
      <button className="primary" disabled={end.isPending}>Shrink it</button>
    </form>}
    {!buried && choice === "buried" && <form className="panel" onSubmit={e => { e.preventDefault(); end.mutate({ slug: p.slug, ownerToken: token, choice: "buried", epitaph }); }}>
      <label>Last words for the headstone<input maxLength={120} value={epitaph} onChange={e => setEpitaph(e.target.value)} /></label>
      <p>Burying is final. You get no second resolution.</p>
      <button className="primary" disabled={end.isPending}>Bury it for good</button>
    </form>}
    <Problem error={end.error} />
    {!buried && !quitOpen && <p><button className="quiet" onClick={() => setChoice(choice ? null : "buried")}>{choice ? "Keep it alive" : "Give up early"}</button></p>}

    <section>
      <label className="check"><input type="checkbox" checked={p.isPublic} disabled={visibility.isPending} onChange={e => visibility.mutate({ slug: p.slug, ownerToken: token, isPublic: e.target.checked })} />Show on the public wall</label>
      {p.hidden && <p className="problem">Reports took this page off the wall.</p>}
      <p>Save your private link. It is the only way back in from another phone.</p>
      <CopyButton text={`${location.origin}/r/${p.slug}#key=${token}`} label="Copy my private link" />
    </section>
  </>;
}

function Reminders({ role, name, slug, m }: { role: Role; name: string; slug: string; m: Meta }) {
  return <section className="panel">
    <h2>{role === "owner" ? "Get reminded" : "Remember to check in on them"}</h2>
    <p>A weekly 6pm calendar entry until February 15. No email needed.</p>
    <div className="row">
      <a className="button primary" href={`/cal/${slug}/${role}.ics`}>Add to Apple or Outlook</a>
      <a className="button" href={googleLink(role, name, slug, m)} target="_blank" rel="noreferrer">Add to Google Calendar</a>
    </div>
  </section>;
}

function Remove({ slug, token, id, name }: { slug: string; token: string; id: number; name: string }) {
  const utils = trpc.useUtils();
  const remove = trpc.removeWitness.useMutation({ onSuccess: () => utils.get.invalidate() });
  const [sure, setSure] = useState(false);
  return <> <button className="quiet" disabled={remove.isPending} onClick={() => sure ? remove.mutate({ slug, ownerToken: token, witnessId: id }) : setSure(true)}>{sure ? `Confirm: remove ${name}` : "Remove"}</button></>;
}

function Bs({ slug, token, mine }: { slug: string; token: string; mine: string | null }) {
  const utils = trpc.useUtils();
  const call = trpc.callBs.useMutation({ onSuccess: () => utils.get.invalidate() });
  const [reason, setReason] = useState("");
  if (mine) return <p className="panel">Nudge sent. Waiting to hear back.</p>;
  return <form className="panel" onSubmit={e => { e.preventDefault(); call.mutate({ slug, witnessToken: token, reason }); }}>
    <h2>Is that a real trade?</h2>
    <label>Think they can do better? Say why<input required maxLength={140} value={reason} onChange={e => setReason(e.target.value)} placeholder="You never get up on Saturdays anyway" /></label>
    <Problem error={call.error} />
    <button className="primary" disabled={call.isPending}>Send a nudge</button>
  </form>;
}

function Vote({ slug, token, weekId }: { slug: string; token: string; weekId: number }) {
  const utils = trpc.useUtils();
  const vote = trpc.vote.useMutation({ onSuccess: () => utils.get.invalidate() });
  const cast = (accept: boolean) => vote.mutate({ slug, witnessToken: token, weekId, accept });
  return <div className="row">
    <button className="primary" disabled={vote.isPending} onClick={() => cast(false)}>Reject it</button>
    <button disabled={vote.isPending} onClick={() => cast(true)}>Let it slide</button>
    <Problem error={vote.error} />
  </div>;
}

function Roast({ cost, busy, send }: { cost: string; busy: boolean; send: (note: string) => void }) {
  const [note, setNote] = useState("");
  return <form onSubmit={e => { e.preventDefault(); send(note); setNote(""); }}>
    <label>Roast them<input required maxLength={140} value={note} onChange={e => setNote(e.target.value)} /></label>
    <button disabled={busy}>Send roast ({cost})</button>
  </form>;
}
