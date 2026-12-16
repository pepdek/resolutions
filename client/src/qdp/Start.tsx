import { useState } from "react";
import { useLocation } from "wouter";
import { api, store, tokenKey } from "./api";
import { Button, Shell } from "./Shell";

const IDEAS = ["Run every single day", "Not text my ex", "Read 10 pages a night", "No DoorDash", "Gym 5x a week", "No phone in bed", "Learn Spanish. Actually.", "Dry January, all of it"];

export default function Start() {
  const [, go] = useLocation();
  const [name, setName] = useState(store.get("qdp:name") ?? "");
  const [res, setRes] = useState("");
  const beforeSeason = new Date() < new Date("2027-01-01T00:00:00");
  const [now, setNow] = useState(!beforeSeason);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || res.trim().length < 3) { setErr("Name and resolution. That's all we need. That's all you've got."); return; }
    setBusy(true); setErr("");
    try {
      const r = await api.create(name.trim(), res.trim(), now);
      store.set(tokenKey(r.slug), r.token); store.set("qdp:name", name.trim());
      go(`/p/${r.slug}?k=${r.token}&new=1`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <Shell title="Start a death pool · Resolutions With Friends">
      <form className="q-form" onSubmit={submit}>
        <p className="q-kicker">Step 1 of 1. We kept it short. You're welcome.</p>
        <h1 className="q-h1 med">Name the thing you're going to try not to quit.</h1>
        <label>Your first name
          <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Pep" autoComplete="given-name" />
        </label>
        <label>I will…
          <input value={res} maxLength={90} onChange={e => setRes(e.target.value)} placeholder="run every single day" />
        </label>
        <div className="q-chips">
          {IDEAS.map(i => <button type="button" key={i} className="q-chip" onClick={() => setRes(i)}>{i}</button>)}
        </div>
        {beforeSeason && (
          <fieldset className="q-choice">
            <legend>The clock starts</legend>
            <label><input type="radio" checked={!now} onChange={() => setNow(false)} /> Jan 1, like a normal person</label>
            <label><input type="radio" checked={now} onChange={() => setNow(true)} /> Today. Show-off.</label>
          </fieldset>
        )}
        {err && <p className="q-err">{err}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Digging the grave…" : "Open the betting"}</Button>
        <p className="q-dim">Free. No account. You get a secret owner link; lose it and you lose control of your own funeral.</p>
      </form>
    </Shell>
  );
}
