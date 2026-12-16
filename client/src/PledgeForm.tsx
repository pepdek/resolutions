import { useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { goalProblem, priceProblem } from "../../shared/rules";
import { trpc } from "@/lib/trpc";
import { browserKey, saveOwner } from "@/lib/me";
import { cameFrom, sourceTag } from "@/lib/grow";
import { Problem } from "@/ui";
import { track } from "@/lib/analytics";

/** An assistant can hand over a filled-in form. The values sit after #, so they never reach server logs. */
function prefill() {
  const q = new URLSearchParams(location.hash.slice(1));
  const get = (k: string, max: number) => (q.get(k) ?? "").slice(0, max);
  return { name: get("name", 40), goal: get("goal", 100), price: get("price", 100) };
}

export default function PledgeForm() {
  const [, go] = useLocation();
  const [given] = useState(prefill);
  const [name, setName] = useState(given.name);
  const [goal, setGoal] = useState(given.goal);
  const [price, setPrice] = useState(given.price);
  const [isPublic, setPublic] = useState(true);
  const [touched, setTouched] = useState({ goal: !!given.goal, price: !!given.price });
  const create = trpc.create.useMutation({ onSuccess: (r, input) => { track("create_resolution", { visibility: input.isPublic ? "public" : "private" }); saveOwner(r.slug, r.ownerToken); try { sessionStorage.setItem("rwf.fresh", r.slug); } catch { /* only changes a heading */ } go(`/r/${r.slug}`); } });

  const goalError = touched.goal && goal ? goalProblem(goal) : null;
  const priceError = touched.price && price ? priceProblem(price, goal) : null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched({ goal: true, price: true });
    if (!goalProblem(goal) && !priceProblem(price, goal)) create.mutate({ name, goal, price, isPublic, browserKey: browserKey(), source: sourceTag(), from: cameFrom()?.slug });
  };

  return <form className="slip" onSubmit={submit}>
    <label>I will
      <input required maxLength={100} placeholder="run three mornings a week" value={goal} onChange={e => setGoal(e.target.value)} onBlur={() => setTouched(t => ({ ...t, goal: true }))} aria-invalid={!!goalError} />
    </label>
    {goalError && <p className="problem" role="alert">{goalError}</p>}
    <label className="cost-field">And I will trade in
      <input required maxLength={100} placeholder="Saturday sleep-ins" value={price} onChange={e => setPrice(e.target.value)} onBlur={() => setTouched(t => ({ ...t, price: true }))} aria-invalid={!!priceError} />
    </label>
    {priceError && <p className="problem" role="alert">{priceError}</p>}
    <label>Your first name
      <input required maxLength={40} autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} />
    </label>
    <Problem error={create.error} />
    <button className="primary" disabled={create.isPending}>{create.isPending ? "Saving…" : "Lock it in"}</button>
    <label className="check"><input type="checkbox" checked={isPublic} onChange={e => setPublic(e.target.checked)} />Put it on the public wall</label>
    <p className="note">Free, no account. You only get one, and it cannot be swapped later.</p>
  </form>;
}
