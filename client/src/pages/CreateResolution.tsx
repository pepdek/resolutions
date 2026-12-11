import { ArrowLeft, ArrowRight, CalendarDays, Check, Loader2, LockKeyhole, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import ResolutionCard, { type ResolutionSummary } from "@/components/ResolutionCard";
import { trpc } from "@/lib/trpc";
import { addDays, inputDate } from "@/lib/resolution";

const initialStart = inputDate();
const initialEnd = inputDate(addDays(new Date(), 90));

type FormState = {
  creatorName: string;
  title: string;
  description: string;
  minimumBehavior: string;
  frequency: string;
  startDate: string;
  endDate: string;
  cadence: "weekly" | "monthly";
};

export default function CreateResolution() {
  const [, navigate] = useLocation();
  const [location] = useLocation();
  const sourceSlug = useMemo(() => new URLSearchParams(window.location.search).get("source") ?? "", [location]);
  const [form, setForm] = useState<FormState>({ creatorName: "", title: "", description: "", minimumBehavior: "", frequency: "Every day", startDate: initialStart, endDate: initialEnd, cadence: "weekly" });
  const sourceQuery = trpc.resolutions.bySlug.useQuery({ slug: sourceSlug }, { enabled: Boolean(sourceSlug) });
  const createMutation = trpc.resolutions.create.useMutation();
  const copyMutation = trpc.resolutions.copy.useMutation();

  useEffect(() => {
    const source = sourceQuery.data?.resolution;
    if (!source) return;
    setForm(current => ({
      ...current,
      title: source.title,
      description: source.description ?? "",
      minimumBehavior: source.minimumBehavior,
      frequency: source.frequency,
      cadence: source.cadence,
    }));
  }, [sourceQuery.data]);

  const preview: ResolutionSummary = {
    slug: "preview",
    creatorName: form.creatorName || "Your name",
    title: form.title || "Your resolution goes here",
    description: form.description || null,
    minimumBehavior: form.minimumBehavior || "The smallest version that counts",
    frequency: form.frequency || "A rhythm that feels realistic",
    startDate: form.startDate,
    endDate: form.endDate,
    cadence: form.cadence,
    status: "active",
  };

  const setField = (field: keyof FormState, value: string) => setForm(current => ({ ...current, [field]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { ...form, description: form.description || undefined };
    const mutation = sourceSlug ? copyMutation : createMutation;
    if (sourceSlug) copyMutation.mutate({ ...input, sourceSlug }, { onSuccess: result => navigate(`/r/${result.resolution?.slug}?owner=${result.ownerToken}`) });
    else createMutation.mutate(input, { onSuccess: result => navigate(`/r/${result.resolution?.slug}?owner=${result.ownerToken}`) });
  };

  const isPending = createMutation.isPending || copyMutation.isPending;
  const error = createMutation.error ?? copyMutation.error;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1fr_0.82fr] lg:gap-20 lg:px-10 lg:pb-28 lg:pt-14">
        <div>
          <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-bold text-ink/50 hover:text-ink"><ArrowLeft size={16} /> Back home</Link>
          <div className="mb-10"><p className="eyebrow text-indigo">{sourceSlug ? "Make it yours" : "Start with one thing"}</p><h1 className="mt-4 max-w-[11ch] text-5xl font-extrabold leading-[0.95] tracking-[-0.07em] sm:text-7xl">A resolution that can survive real life.</h1><p className="mt-6 max-w-xl text-lg leading-8 text-ink/60">Be specific enough to begin, small enough to repeat, and open enough for your friends to help.</p></div>
          <form onSubmit={submit} className="space-y-8 rounded-[28px] border border-ink/10 bg-white p-6 shadow-[0_20px_70px_rgba(23,23,23,0.07)] sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2"><label className="field-label">Your name<input required value={form.creatorName} onChange={e => setField("creatorName", e.target.value)} placeholder="Maya" className="field-input" /></label><label className="field-label">Resolution title<input required value={form.title} onChange={e => setField("title", e.target.value)} placeholder="Make space for a calmer morning" className="field-input" /></label></div>
            <label className="field-label">What will you actually do?<span className="field-hint">The behavior your friends can picture.</span><input required value={form.minimumBehavior} onChange={e => setField("minimumBehavior", e.target.value)} placeholder="10 quiet minutes before my phone" className="field-input" /></label>
            <div className="grid gap-6 sm:grid-cols-2"><label className="field-label">How often?<select value={form.frequency} onChange={e => setField("frequency", e.target.value)} className="field-input"><option>Every day</option><option>5 mornings a week</option><option>3 times a week</option><option>Every weekday</option><option>Once a week</option><option>Custom rhythm</option></select></label><label className="field-label">Check in<select value={form.cadence} onChange={e => setField("cadence", e.target.value as FormState["cadence"])} className="field-input"><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label></div>
            <div className="grid gap-6 sm:grid-cols-2"><label className="field-label"><span className="inline-flex items-center gap-2">Start date <CalendarDays size={14} className="text-indigo" /></span><input required type="date" value={form.startDate} onChange={e => setField("startDate", e.target.value)} className="field-input" /></label><label className="field-label">End date<input required type="date" min={form.startDate} value={form.endDate} onChange={e => setField("endDate", e.target.value)} className="field-input" /></label></div>
            <label className="field-label">A sentence for your people<span className="field-hint">Optional context that makes the invite feel personal.</span><textarea value={form.description} onChange={e => setField("description", e.target.value)} placeholder="I want this to feel like a slower start, not another thing to win." className="field-input min-h-24 resize-y py-3" /></label>
            {error && <p className="rounded-2xl bg-[#FFF0EE] px-4 py-3 text-sm font-semibold text-[#A64A3D]">{error.message}</p>}
            <button type="submit" disabled={isPending} className="button-primary w-full justify-center">{isPending ? <><Loader2 size={18} className="animate-spin" /> Saving your resolution…</> : <>{sourceSlug ? "Create my version" : "Create my resolution"}<ArrowRight size={18} /></>}</button>
            <p className="flex items-start gap-2 text-xs leading-5 text-ink/45"><LockKeyhole size={14} className="mt-0.5 shrink-0 text-indigo" /> No account needed. We’ll give you a private link to keep your messages and check-ins safe.</p>
          </form>
        </div>
        <aside className="lg:pt-24"><div className="sticky top-6"><div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-ink/45"><Sparkles size={15} className="text-indigo" /> Live preview</div><ResolutionCard resolution={preview} messageCount={0} compact /><div className="mt-5 rounded-3xl bg-butter/65 p-5"><p className="flex items-center gap-2 text-sm font-bold"><Check size={16} className="text-indigo" /> A good resolution has a minimum version.</p><p className="mt-2 text-sm leading-6 text-ink/60">On your hardest day, what is the smallest version that still counts?</p></div></div></aside>
      </main>
    </div>
  );
}
