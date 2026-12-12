import { useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { goalProblem, priceProblem } from "../../../shared/rules";
import { trpc } from "@/lib/trpc";
import { mine, saveOwner } from "@/lib/me";
import { Given, Page, Problem } from "@/ui";

/** An assistant can hand over a filled-in form. The values sit after #, so they never reach server logs. */
function prefill() {
  const q = new URLSearchParams(location.hash.slice(1));
  const get = (k: string, max: number) => (q.get(k) ?? "").slice(0, max);
  return { name: get("name", 40), goal: get("goal", 100), price: get("price", 100) };
}

export default function Make() {
  const [given] = useState(prefill);
  const [, go] = useLocation();
  const [name, setName] = useState(given.name);
  const [goal, setGoal] = useState(given.goal);
  const [price, setPrice] = useState(given.price);
  const [isPublic, setPublic] = useState(true);
  const [touched, setTouched] = useState<Record<string, boolean>>({ goal: !!given.goal, price: !!given.price });
  const create = trpc.create.useMutation({ onSuccess: r => { saveOwner(r.slug, r.ownerToken); go(`/r/${r.slug}`); } });
  const existing = mine();

  if (existing) return <Page title="You already have one">
    <h1>You already have one.</h1>
    <p>A second slot does not exist.</p>
    <Link href={`/r/${existing}`} className="button primary">Go to yours</Link>
  </Page>;

  const goalError = touched.goal && goal ? goalProblem(goal) : null;
  const priceError = touched.price && price ? priceProblem(price, goal) : null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched({ goal: true, price: true });
    if (!goalProblem(goal) && !priceProblem(price, goal)) create.mutate({ name, goal, price, isPublic });
  };
  const blur = (k: string) => () => setTouched(t => ({ ...t, [k]: true }));

  return <Page title="Make your one resolution">
    <h1>Make your one resolution</h1>
    <form onSubmit={submit}>
      <label>Your first name
        <input required maxLength={40} autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>I will
        <input required maxLength={100} placeholder="run three mornings a week" value={goal} onChange={e => setGoal(e.target.value)} onBlur={blur("goal")} aria-invalid={!!goalError} />
      </label>
      {goalError && <p className="problem" role="alert">{goalError}</p>}
      <label>I am giving up
        <input required maxLength={100} placeholder="Saturday sleep-ins" value={price} onChange={e => setPrice(e.target.value)} onBlur={blur("price")} aria-invalid={!!priceError} />
      </label>
      {priceError && <p className="problem" role="alert">{priceError}</p>}
      <label className="check"><input type="checkbox" checked={isPublic} onChange={e => setPublic(e.target.checked)} />Put it on the public wall</label>
      {goal && price && <p className="example" aria-live="polite">“I will {goal}. I am giving up <Given>{price}</Given>.”</p>}
      <Problem error={create.error} />
      <button className="primary" disabled={create.isPending}>{create.isPending ? "Saving…" : "Lock it in"}</button>
      <p className="note">The resolution cannot be swapped later, except to shrink it on Quitter’s Day.</p>
    </form>
  </Page>;
}
