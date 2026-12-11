import { ArrowLeft, ArrowRight, Check, Heart, Loader2, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import { trpc } from "@/lib/trpc";
import { promptLabels } from "@/lib/resolution";

const promptOrder = ["encouragement", "difficult_day", "prediction", "challenge"] as const;
type PromptType = typeof promptOrder[number];

export default function MessagePage() {
  const [, params] = useRoute("/r/:slug/message");
  const slug = params?.slug ?? "";
  const [, navigate] = useLocation();
  const resolutionQuery = trpc.resolutions.bySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  const mutation = trpc.resolutions.addMessage.useMutation();
  const [promptType, setPromptType] = useState<PromptType>("encouragement");
  const [senderName, setSenderName] = useState("");
  const [body, setBody] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  if (resolutionQuery.isLoading) return <div className="flex min-h-screen items-center justify-center bg-paper text-indigo"><Loader2 size={28} className="animate-spin" /></div>;
  if (!resolutionQuery.data?.resolution) return <div className="flex min-h-screen items-center justify-center bg-paper"><p>That resolution is no longer available.</p></div>;
  const resolution = resolutionQuery.data.resolution;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    mutation.mutate({ slug, promptType, senderName, body, isAnonymous }, { onSuccess: () => navigate(`/r/${slug}/thanks`) });
  };

  return <div className="min-h-screen bg-paper text-ink"><SiteHeader /><main className="mx-auto max-w-3xl px-5 pb-24 pt-8 sm:px-8 lg:pt-16"><Link href={`/r/${slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-ink/50 hover:text-ink"><ArrowLeft size={16} /> Back to {resolution.creatorName}&apos;s resolution</Link><div className="mt-12 max-w-xl"><p className="eyebrow text-indigo">Leave a note for {resolution.creatorName}</p><h1 className="mt-4 text-5xl font-extrabold leading-[0.95] tracking-[-0.07em] sm:text-7xl">Say the thing they’ll want to hear later.</h1><p className="mt-6 text-lg leading-8 text-ink/60">One thoughtful message can make a resolution feel less like a solo project.</p></div><form onSubmit={submit} className="mt-12 rounded-[28px] border border-ink/10 bg-white p-6 shadow-[0_20px_70px_rgba(23,23,23,0.07)] sm:p-8"><fieldset><legend className="text-sm font-bold">What kind of note is this?</legend><div className="mt-4 grid gap-2 sm:grid-cols-2">{promptOrder.map(type => <button type="button" key={type} onClick={() => setPromptType(type)} className={`rounded-2xl border px-4 py-4 text-left text-sm font-bold transition ${promptType === type ? "border-indigo bg-lavender text-ink" : "border-ink/10 bg-paper/55 text-ink/60 hover:border-ink/25"}`}>{promptLabels[type]}<span className="mt-1 block text-xs font-medium text-ink/45">{type === "encouragement" ? "Remind them why this matters." : type === "difficult_day" ? "Write for the day they want to quit." : type === "prediction" ? "Call your shot on what happens next." : "Offer a kind, specific nudge."}</span></button>)}</div></fieldset><label className="field-label mt-8">Your message<textarea required minLength={3} maxLength={800} value={body} onChange={e => setBody(e.target.value)} placeholder="I know mornings are not always easy, but I’ve seen how much better your day feels when you make this space…" className="field-input min-h-36 resize-y py-3" /></label><div className="mt-6 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end"><label className="field-label">Your name<input required={!isAnonymous} value={senderName} onChange={e => setSenderName(e.target.value)} placeholder="Jordan" disabled={isAnonymous} className="field-input disabled:opacity-50" /></label><label className="flex items-center gap-3 pb-2 text-sm font-semibold text-ink/65"><input type="checkbox" checked={isAnonymous} onChange={e => setIsAnonymous(e.target.checked)} className="size-4 accent-indigo" /> Send as a friend</label></div>{mutation.error && <p className="mt-5 rounded-2xl bg-[#FFF0EE] px-4 py-3 text-sm font-semibold text-[#A64A3D]">{mutation.error.message}</p>}<button type="submit" disabled={mutation.isPending} className="button-primary mt-8 w-full justify-center">{mutation.isPending ? <><Loader2 size={18} className="animate-spin" /> Sending your note…</> : <>Send this note <ArrowRight size={18} /></>}</button><p className="mt-5 flex items-start gap-2 text-xs leading-5 text-ink/45"><LockKeyhole size={14} className="mt-0.5 shrink-0 text-indigo" /> Your message is shared only with the resolution creator.</p></form></main></div>;
}

export function ThanksPage() {
  const [, params] = useRoute("/r/:slug/thanks");
  const slug = params?.slug ?? "";
  const resolutionQuery = trpc.resolutions.bySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  if (resolutionQuery.isLoading) return <div className="flex min-h-screen items-center justify-center bg-paper text-indigo"><Loader2 size={28} className="animate-spin" /></div>;
  const resolution = resolutionQuery.data?.resolution;
  return <div className="min-h-screen bg-paper text-ink"><SiteHeader /><main className="mx-auto max-w-3xl px-5 pb-24 pt-16 sm:px-8 lg:pt-28"><div className="flex size-14 items-center justify-center rounded-full bg-butter"><Heart size={26} fill="currentColor" /></div><p className="eyebrow mt-8 text-indigo">Note delivered</p><h1 className="mt-4 max-w-[10ch] text-6xl font-extrabold leading-[0.92] tracking-[-0.08em]">That was a good friend move.</h1><p className="mt-7 max-w-xl text-lg leading-8 text-ink/60">{resolution ? `${resolution.creatorName} can now keep your note close on the days this resolution needs it.` : "Your note is on its way."}</p><div className="mt-10 flex flex-col gap-3 sm:flex-row"><Link href={`/create?source=${slug}`} className="button-primary">Make my own resolution <ArrowRight size={18} /></Link><Link href={`/r/${slug}`} className="button-secondary">Back to the resolution</Link></div></main></div>;
}
