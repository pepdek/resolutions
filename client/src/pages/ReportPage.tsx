import { ArrowLeft, ArrowRight, Check, Loader2, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import { trpc } from "@/lib/trpc";

export default function ReportPage() {
  const [, params] = useRoute("/r/:slug/report");
  const slug = params?.slug ?? "";
  const [, navigate] = useLocation();
  const resolutionQuery = trpc.resolutions.bySlug.useQuery({ slug }, { enabled: Boolean(slug) });
  const report = trpc.resolutions.report.useMutation();
  const [reason, setReason] = useState<"harassment" | "spam" | "privacy" | "other">("harassment");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);

  if (resolutionQuery.isLoading) return <div className="flex min-h-screen items-center justify-center bg-paper text-indigo"><Loader2 size={28} className="animate-spin" /></div>;
  const resolution = resolutionQuery.data?.resolution;
  if (!resolution) return <div className="flex min-h-screen items-center justify-center bg-paper"><p>That resolution is no longer available.</p></div>;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    report.mutate({ slug, reason, note: note || undefined }, { onSuccess: () => setSent(true) });
  };

  return <div className="min-h-screen bg-paper text-ink"><SiteHeader /><main className="mx-auto max-w-xl px-5 pb-24 pt-10 sm:px-8 lg:pt-20"><Link href={`/r/${slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-ink/50 hover:text-ink"><ArrowLeft size={16} /> Back to the resolution</Link>{sent ? <div className="mt-20"><div className="flex size-14 items-center justify-center rounded-full bg-butter"><Check size={26} /></div><p className="eyebrow mt-8 text-indigo">Report received</p><h1 className="mt-4 text-5xl font-extrabold leading-[0.95] tracking-[-0.07em]">Thanks for looking out for the room.</h1><p className="mt-6 text-lg leading-8 text-ink/60">We’ve recorded the report for review. You can return to the resolution now.</p><button type="button" onClick={() => navigate(`/r/${slug}`)} className="button-primary mt-8">Back to resolution <ArrowRight size={18} /></button></div> : <><div className="mt-14"><div className="flex size-12 items-center justify-center rounded-full bg-[#FFF0EE] text-[#A64A3D]"><ShieldAlert size={22} /></div><p className="eyebrow mt-8 text-[#A64A3D]">Keep it kind</p><h1 className="mt-4 text-5xl font-extrabold leading-[0.95] tracking-[-0.07em]">Something here doesn’t feel right?</h1><p className="mt-6 text-lg leading-8 text-ink/60">Tell us what needs attention. You don’t need an account.</p></div><form onSubmit={submit} className="mt-10 space-y-6 rounded-[28px] border border-ink/10 bg-white p-6 shadow-sm sm:p-8"><label className="field-label">What’s the issue?<select value={reason} onChange={e => setReason(e.target.value as typeof reason)} className="field-input"><option value="harassment">Harassment or unwanted contact</option><option value="spam">Spam or promotion</option><option value="privacy">A privacy concern</option><option value="other">Something else</option></select></label><label className="field-label">Anything else to share?<textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Optional context for the review" className="field-input min-h-28 resize-y py-3" /></label>{report.error && <p className="rounded-2xl bg-[#FFF0EE] px-4 py-3 text-sm font-semibold text-[#A64A3D]">{report.error.message}</p>}<button type="submit" disabled={report.isPending} className="button-primary w-full justify-center">{report.isPending ? <><Loader2 size={18} className="animate-spin" /> Sending report…</> : <>Send report <ArrowRight size={18} /></>}</button></form></>}</main></div>;
}
