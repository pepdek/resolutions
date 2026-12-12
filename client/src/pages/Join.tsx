import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { saveWitness, witnessToken } from "@/lib/me";
import { Given, Page, Problem } from "@/ui";

export default function Join() {
  const { slug = "" } = useParams();
  const [, go] = useLocation();
  const [name, setName] = useState("");
  const [code] = useState(() => location.hash.slice(1));
  const pact = trpc.get.useQuery({ slug });
  const join = trpc.join.useMutation({ onSuccess: r => { saveWitness(slug, r.witnessToken); go(`/r/${slug}`); } });
  if (witnessToken(slug)) return <Page title="You are a witness">
    <h1>You are already a witness.</h1>
    <button className="primary" onClick={() => go(`/r/${slug}`)}>Open it</button>
  </Page>;
  const p = pact.data;
  return <Page title="Be a witness">
    <Problem error={pact.error} />
    {p && <>
      <h1>{p.name} wants you as a witness.</h1>
      <p className="example">“I will {p.goal}. I am giving up <Given>{p.price}</Given>.”</p>
      <p>You read the price, call BS if it sounds cheap, and vote on excuses. You do not need a resolution of your own.</p>
      <form onSubmit={e => { e.preventDefault(); join.mutate({ slug, code, name }); }}>
        <label>Your first name<input required maxLength={40} autoComplete="given-name" value={name} onChange={e => setName(e.target.value)} /></label>
        <Problem error={join.error} />
        <button className="primary" disabled={join.isPending}>{join.isPending ? "Taking the seat…" : "Take the witness seat"}</button>
      </form>
    </>}
  </Page>;
}
