import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Page, Problem } from "@/ui";

export default function Code() {
  const [, go] = useLocation();
  const [code, setCode] = useState("");
  const find = trpc.byCode.useMutation({ onSuccess: r => go(`/r/${r.slug}`) });
  return <Page title="Enter a code">
    <h1>Got a code?</h1>
    <p>Type the six characters from your friend’s story or message.</p>
    <form onSubmit={e => { e.preventDefault(); find.mutate({ code }); }}>
      <label>Code<input required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} value={code} onChange={e => setCode(e.target.value.toUpperCase())} /></label>
      <Problem error={find.error} />
      <button className="primary" disabled={find.isPending}>Open their page</button>
    </form>
  </Page>;
}
