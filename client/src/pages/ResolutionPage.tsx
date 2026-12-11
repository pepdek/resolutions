import { ArrowRight, Check, Clipboard, Heart, Loader2, LockKeyhole, MessageCircle, RotateCcw, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import ResolutionCard from "@/components/ResolutionCard";
import { trpc } from "@/lib/trpc";
import { addDays, displayDate, inputDate, promptLabels, statusLabels } from "@/lib/resolution";
import NotFound from "@/pages/NotFound";

function getOwnerToken() {
  return new URLSearchParams(window.location.search).get("owner") ?? "";
}

export default function ResolutionPage() {
  const [, params] = useRoute("/r/:slug");
  const slug = params?.slug ?? "";
  const [, navigate] = useLocation();
  const ownerToken = useMemo(getOwnerToken, []);
  const publicQuery = trpc.resolutions.bySlug.useQuery({ slug }, { enabled: Boolean(slug) && !ownerToken });
  const ownerQuery = trpc.resolutions.owner.useQuery({ slug, ownerToken }, { enabled: Boolean(slug) && Boolean(ownerToken) });
  const trackShare = trpc.resolutions.trackShare.useMutation();
  const deleteMessage = trpc.resolutions.deleteMessage.useMutation({ onSuccess: () => ownerQuery.refetch() });
  const checkIn = trpc.resolutions.checkIn.useMutation({ onSuccess: () => ownerQuery.refetch() });
  const [checkInStatus, setCheckInStatus] = useState<"on_track" | "behind" | "restarting" | "completed">("on_track");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const publicData = publicQuery.data;
  const ownerData = ownerQuery.data;
  const resolution = ownerToken ? ownerData?.resolution : publicData?.resolution;

  if (publicQuery.isLoading || ownerQuery.isLoading) return <LoadingPage />;
  if (publicQuery.error?.data?.code === "NOT_FOUND" || ownerQuery.error?.data?.code === "NOT_FOUND") return <NotFound />;
  if (ownerToken && ownerQuery.error) return <InvalidOwnerPage />;
  if (!resolution) return <LoadingPage />;

  const share = async () => {
    const url = ownerToken ? window.location.href : `${window.location.origin}/r/${resolution.slug}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { /* clipboard may be unavailable in embedded preview */ }
    trackShare.mutate({ slug: resolution.slug, channel: "copy_link" });
  };

  const submitCheckIn = (event: React.FormEvent) => {
    event.preventDefault();
    checkIn.mutate({ slug, ownerToken, status: checkInStatus, note: note || undefined, periodStart: inputDate(), periodEnd: inputDate(addDays(new Date(), resolution.cadence === "weekly" ? 7 : 30)) });
    setNote("");
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:px-8 lg:px-10 lg:pt-16">
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="eyebrow text-indigo">{ownerToken ? "Your private resolution" : "A resolution with friends"}</p><h1 className="mt-4 max-w-[13ch] text-5xl font-extrabold leading-[0.94] tracking-[-0.07em] sm:text-7xl">{ownerToken ? "Keep the promise human." : `${resolution.creatorName} is making space for this.`}</h1></div><div className="self-start sm:self-auto"><button type="button" onClick={share} className="button-secondary"><Clipboard size={16} />{copied ? "Link copied" : ownerToken ? "Copy private link" : "Copy share link"}</button>{!ownerToken && <p className="mt-2 text-right text-xs font-semibold text-ink/40">Best shared with 1–8 friends</p>}</div></div>
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div><ResolutionCard resolution={resolution} messageCount={ownerToken ? ownerData?.messages.length ?? 0 : publicData?.messageCount ?? 0} />{!ownerToken && <><div className="mt-5 rounded-3xl border border-ink/8 bg-white/70 p-6"><div className="flex items-start gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-butter"><Heart size={17} fill="currentColor" /></div><div><h2 className="font-bold">Want to support this one?</h2><p className="mt-1 text-sm leading-6 text-ink/60">Leave a note for the day they need it most. No account or app download required.</p><Link href={`/r/${slug}/message`} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-indigo hover:underline">Leave a message <ArrowRight size={16} /></Link></div></div></div><Link href={`/r/${slug}/report`} className="mt-4 inline-flex px-1 text-xs font-semibold text-ink/35 underline-offset-4 hover:text-ink hover:underline">Report an issue</Link></>}
          </div>
          {ownerToken && ownerData ? <div className="space-y-5"><section className="rounded-[28px] border border-ink/10 bg-white p-6 shadow-sm sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="eyebrow text-indigo">Friend inbox</p><h2 className="mt-2 text-2xl font-extrabold tracking-[-0.045em]">Notes for the road</h2></div><MessageCircle size={21} className="text-indigo" /></div><div className="mt-6 space-y-3">{ownerData.messages.length === 0 ? <div className="rounded-2xl bg-lavender/60 p-5 text-sm leading-6 text-ink/60">Your first message will land here. Share the link with someone who gets it.</div> : ownerData.messages.map(message => <div key={message.id} className="group rounded-2xl border border-ink/8 p-4"><div className="flex items-start justify-between gap-3"><div><span className="eyebrow text-indigo">{promptLabels[message.promptType]}</span><p className="mt-2 text-[15px] leading-6 text-ink/80">{message.body}</p><p className="mt-3 text-xs font-semibold text-ink/45">{message.isAnonymous ? "A friend" : message.senderName}</p></div><button type="button" onClick={() => deleteMessage.mutate({ slug, ownerToken, messageId: message.id })} className="rounded-full p-2 text-ink/25 opacity-70 transition hover:bg-[#FFF0EE] hover:text-[#A64A3D] sm:opacity-0 sm:group-hover:opacity-100" aria-label="Delete message"><Trash2 size={15} /></button></div></div>)}</div></section>
            <section className="rounded-[28px] border border-ink/10 bg-ink p-6 text-paper shadow-sm sm:p-7"><div className="flex items-start justify-between gap-4"><div><p className="eyebrow text-[#BDB7FF]">{resolution.cadence === "weekly" ? "Weekly" : "Monthly"} check-in</p><h2 className="mt-2 text-2xl font-extrabold tracking-[-0.045em]">How is it going?</h2></div><RotateCcw size={20} className="text-[#BDB7FF]" /></div><form onSubmit={submitCheckIn} className="mt-6"><div className="grid grid-cols-2 gap-2">{(Object.keys(statusLabels) as Array<keyof typeof statusLabels>).map(status => <button type="button" key={status} onClick={() => setCheckInStatus(status)} className={`rounded-2xl border px-3 py-3 text-left text-sm font-bold transition ${checkInStatus === status ? "border-[#BDB7FF] bg-[#BDB7FF] text-ink" : "border-white/15 bg-white/5 text-paper/70 hover:bg-white/10"}`}>{statusLabels[status]}</button>)}</div><textarea value={note} onChange={e => setNote(e.target.value)} placeholder="A sentence about this week (optional)" className="mt-4 min-h-20 w-full resize-y rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-paper outline-none placeholder:text-paper/35 focus:border-[#BDB7FF]" /><button type="submit" disabled={checkIn.isPending} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-butter px-5 text-sm font-bold text-ink transition hover:-translate-y-0.5 disabled:opacity-60">{checkIn.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save this check-in</button></form></section>
            <div className="flex items-start gap-2 px-1 text-xs leading-5 text-ink/45"><LockKeyhole size={14} className="mt-0.5 shrink-0 text-indigo" /> Keep this private link somewhere safe. It is the key to your messages and check-ins.</div>
          </div> : <div className="space-y-5"><section className="rounded-[28px] bg-butter/70 p-7"><p className="eyebrow text-ink/50">Make it yours</p><h2 className="mt-3 max-w-[12ch] text-3xl font-extrabold leading-[0.98] tracking-[-0.055em]">Their resolution can be your starting point.</h2><p className="mt-4 text-sm leading-6 text-ink/65">Copy the shape, adapt the behavior, and invite your own people.</p><Link href={`/create?source=${resolution.slug}`} className="button-primary mt-6">Copy or adapt this <ArrowRight size={17} /></Link></section><section className="rounded-[28px] border border-ink/8 bg-white/70 p-7"><p className="eyebrow text-indigo">The useful part</p><ul className="mt-4 space-y-3 text-sm leading-6 text-ink/65"><li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-indigo" /> Messages arrive without a sign-up wall.</li><li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-indigo" /> The creator sees every note in one private place.</li><li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-indigo" /> Missed weeks have a restart button, not a guilt trip.</li></ul></section></div>}
        </div>
        {ownerToken && ownerData && ownerData.checkIns.length > 0 && <section className="mt-10 rounded-[28px] border border-ink/8 bg-white/70 p-6 sm:p-7"><p className="eyebrow text-indigo">Your check-in history</p><div className="mt-5 flex flex-wrap gap-3">{ownerData.checkIns.map(check => <div key={check.id} className="rounded-2xl bg-paper px-4 py-3"><p className="text-sm font-bold">{statusLabels[check.status]}</p><p className="mt-1 text-xs text-ink/45">{displayDate(check.periodStart)} · {check.note || "No note added"}</p></div>)}</div></section>}
      </main>
    </div>
  );
}

function LoadingPage() {
  return <div className="flex min-h-screen items-center justify-center bg-paper text-indigo"><Loader2 size={28} className="animate-spin" /></div>;
}

function InvalidOwnerPage() {
  return <div className="min-h-screen bg-paper text-ink"><SiteHeader /><main className="mx-auto max-w-xl px-5 pb-24 pt-20 sm:px-8 lg:pt-32"><div className="flex size-12 items-center justify-center rounded-full bg-lavender text-indigo"><LockKeyhole size={22} /></div><p className="eyebrow mt-8 text-indigo">Private link check</p><h1 className="mt-4 text-5xl font-extrabold leading-[0.95] tracking-[-0.07em]">That creator link doesn’t look right.</h1><p className="mt-6 text-lg leading-8 text-ink/60">Open the original link from when you created the resolution, or use the recovery form if you saved the slug and token separately.</p><Link href="/recover" className="button-primary mt-8">Open recovery <ArrowRight size={18} /></Link></main></div>;
}
