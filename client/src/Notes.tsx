import { useState } from "react";
import { Link } from "wouter";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../server/routers";
import { NOTE_MAX, WRAP_CHEERS, cheersLabel, noteOpens, noteSlots } from "../../shared/rules";
import { trpc } from "@/lib/trpc";
import { browserKey, walletKey } from "@/lib/me";
import { rememberFrom } from "@/lib/grow";
import { Problem } from "@/ui";

type Data = inferRouterOutputs<AppRouter>["get"];
type Meta = inferRouterOutputs<AppRouter>["meta"];
const short = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

/** The one-tap way from helping a friend to having your own page. */
export function MakeYours({ p, said }: { p: Data; said: string }) {
  return <div className="yours">
    <p><strong>{said}</strong> Make yours, then send it back to {p.name}.</p>
    <Link className="button primary" href="/make" onClick={() => rememberFrom({ slug: p.slug, name: p.name })}>Make yours and get one back</Link>
  </div>;
}

/** Sealed notes, one for each check-in week. The empty ones are the ask. */
export function Notes({ p, m, ownerToken, canMake }: { p: Data; m: Meta; ownerToken?: string; canMake: boolean }) {
  const utils = trpc.useUtils();
  const done = { onSuccess: () => { utils.get.invalidate(); utils.wallet.invalidate(); } };
  const write = trpc.writeNote.useMutation(done);
  const remove = trpc.removeNote.useMutation(done);
  const [slot, setSlot] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [wrap, setWrap] = useState(false);
  const owner = p.role === "owner";
  const mine = p.notes.some(n => n.mine);
  const slots = Array.from({ length: noteSlots(m) }, (_, i) => ({ i, opens: noteOpens(i, m), note: p.notes.find(n => n.slot === i) }));
  const canWrite = !owner && !mine && p.ending !== "buried";
  const empty = slots.filter(s => !s.note && s.opens > m.now).length;

  return <section>
    <h2>{owner ? "Notes from your friends" : `Leave ${p.name} a sealed note`}</h2>
    <p>{p.notes.length} of {slots.length} in. {owner ? "One opens each check-in week." : "Pick a week. It stays sealed until then."}</p>
    <ul className="slots">{slots.map(({ i, opens, note }) => {
      const isOpen = opens <= m.now;
      return <li key={i} className={note ? (note.wrapped ? "filled wrapped" : "filled") : "gap"}>
        <span className="when">{short(opens)}</span>
        {note ? <>
          <strong>{note.fromName}</strong>
          {note.body ? <span>“{note.body}”</span> : <span>Sealed</span>}
          {owner && <button className="quiet" onClick={() => remove.mutate({ slug: p.slug, ownerToken: ownerToken!, noteId: note.id })}>Remove</button>}
        </> : isOpen ? <span>No note this week.</span>
          : canWrite ? <button aria-expanded={slot === i} onClick={() => setSlot(i)}>Write this one</button>
          : <span>Empty</span>}
      </li>;
    })}</ul>
    {canWrite && slot !== null && <form className="panel" onSubmit={e => { e.preventDefault(); write.mutate({ slug: p.slug, browserKey: browserKey(), ownerToken, slot, fromName: name, body, wrap, walletKey: walletKey() }); }}>
      <label>Your note for {short(noteOpens(slot, m))}<input required maxLength={NOTE_MAX} value={body} onChange={e => setBody(e.target.value)} /></label>
      <label>Your first name<input required maxLength={40} autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} /></label>
      {m.wraps && <label className="check"><input type="checkbox" checked={wrap} onChange={e => setWrap(e.target.checked)} />Wrap it in gold ({cheersLabel(WRAP_CHEERS)})</label>}
      <Problem error={write.error} />
      <button className="primary" disabled={write.isPending}>Seal it</button>
    </form>}
    {owner && empty > 0 && <p>{empty} {empty === 1 ? "week is" : "weeks are"} still empty. Send your link to fill them.</p>}
    {mine && canMake && <MakeYours p={p} said="Your note is sealed." />}
  </section>;
}
