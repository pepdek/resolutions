import { useState } from "react";
import { useLocation } from "wouter";
import { api, store, tokenKey } from "./api";
import { Button, Shell } from "./Shell";

const IDEAS = ["Run every day", "No DoorDash", "Read 10 pages a night", "No phone in bed"];

export default function Start() {
  const [, go] = useLocation();
  const [name, setName] = useState(store.get("qdp:name") ?? "");
  const [res, setRes] = useState("");
  const beforeSeason = new Date() < new Date("2027-01-01T00:00:00");
  const [now, setNow] = useState(!beforeSeason);
  const [onWall, setOnWall] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || res.trim().length < 3) { setErr("Add your first name and your resolution."); return; }
    setBusy(true); setErr("");
    try {
      const r = await api.create(name.trim(), res.trim(), now, onWall);
      store.set(tokenKey(r.slug), r.token); store.set("qdp:name", name.trim());
      go(`/p/${r.slug}?k=${r.token}&new=1`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <Shell title="Start your pool · Resolutions With Friends" cta={false}>
      <form className="q-form" onSubmit={submit}>
        <h1 className="q-h1 med">What's your resolution?</h1>
        <label>Your first name
          <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Pep" autoComplete="given-name" />
        </label>
        <label>Your resolution
          <input value={res} maxLength={90} onChange={e => setRes(e.target.value)} placeholder="Run every day" />
        </label>
        <div className="q-chips" aria-label="Examples">
          {IDEAS.map(i => <button type="button" key={i} className="q-chip" onClick={() => setRes(i)}>{i}</button>)}
        </div>
        {beforeSeason && (
          <fieldset className="q-choice">
            <legend>Start the clock</legend>
            <label><input type="radio" checked={!now} onChange={() => setNow(false)} /> Jan 1</label>
            <label><input type="radio" checked={now} onChange={() => setNow(true)} /> Today</label>
          </fieldset>
        )}
        <label className="q-check"><input type="checkbox" checked={onWall} onChange={e => setOnWall(e.target.checked)} />
          If it dies, put it on the public wall (first name and resolution only)</label>
        {err && <p className="q-err">{err}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Starting…" : "Start your pool"}</Button>
        <p className="q-fine">Free, no account. You'll get a private link to check in from.</p>
      </form>
    </Shell>
  );
}
