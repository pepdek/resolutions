import { ArrowRight, Copy, Heart, MessageCircle, ShieldCheck, Sparkles, TrendingUp, Users } from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import ResolutionCard, { type ResolutionSummary } from "@/components/ResolutionCard";
import { trpc } from "@/lib/trpc";

const exampleResolution: ResolutionSummary = {
  slug: "example",
  creatorName: "Maya",
  title: "Make space for a calmer morning",
  description: "A small promise to myself, made easier to keep with people I love nearby.",
  minimumBehavior: "10 quiet minutes before my phone",
  frequency: "5 mornings a week",
  startDate: "2026-01-05",
  endDate: "2026-03-29",
  cadence: "weekly",
  status: "active",
};

const steps = [
  { number: "01", icon: Sparkles, title: "Name the thing", body: "Turn a hope into a clear, measurable resolution that still feels like you." },
  { number: "02", icon: Copy, title: "Send the link", body: "Invite the people who know your good intentions—and your hard days." },
  { number: "03", icon: MessageCircle, title: "Keep showing up", body: "Get notes, make a weekly check-in, and restart without the drama." },
];

const pairedPreview = [
  { sourceSlug: "seed50-01", targetSlug: "seed50-25", source: "Make mornings less frantic", target: "Phone-free until I have shoes on" },
  { sourceSlug: "seed50-02", targetSlug: "seed50-27", source: "Read ten pages before bed", target: "Two pages still count" },
  { sourceSlug: "seed50-03", targetSlug: "seed50-28", source: "Walk after lunch", target: "Walk while the coffee cools" },
  { sourceSlug: "seed50-04", targetSlug: "seed50-29", source: "Call home on Sundays", target: "Voice note home" },
];

export default function Home() {
  const momentum = trpc.momentum.preview.useQuery();
  const current = momentum.data?.current ?? { starterResolutions: 50, adaptedResolutions: 26, seedEvents: 76 };
  const modeledPairs = momentum.data?.modeledPairedResolutions ?? 96;
  const modeledTurns = momentum.data?.modeledFriendTurns ?? 184;

  return (
    <div className="min-h-screen overflow-hidden bg-paper text-ink">
      <SiteHeader />
      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 sm:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:px-10 lg:pb-32 lg:pt-24">
          <div className="absolute -left-40 top-12 size-[420px] rounded-full bg-butter/55 blur-3xl" aria-hidden="true" />
          <div className="relative z-10 max-w-xl">
            <p className="eyebrow text-indigo">A little more together</p>
            <h1 className="mt-6 max-w-[11ch] text-[clamp(3.4rem,8vw,6.6rem)] font-extrabold leading-[0.91] tracking-[-0.08em] text-ink">Make a resolution your friends can help you keep.</h1>
            <p className="mt-7 max-w-[30rem] text-lg leading-8 text-ink/65 sm:text-xl">A warm, simple place to choose one thing, invite your people, and keep going when the first spark wears off.</p>
            <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link href="/create" className="button-primary"><span>Create my resolution</span><ArrowRight size={18} /></Link>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink/50"><ShieldCheck size={16} className="text-indigo" /> Free to start · no account needed</span>
            </div>
            <div className="mt-10 flex items-center gap-3 text-sm text-ink/55"><div className="flex -space-x-2"><span className="avatar bg-[#F2B3A5]">A</span><span className="avatar bg-[#B7D8C1]">J</span><span className="avatar bg-[#C8C2F7]">S</span><span className="avatar bg-[#F3D98C]">+</span></div><span>Made for real friends, in any time zone.</span></div>
          </div>
          <div className="relative z-10 lg:pl-8">
            <div className="absolute -right-12 -top-10 hidden rounded-full border border-indigo/20 bg-white/60 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-indigo shadow-sm sm:block">A resolution, not a performance</div>
            <div className="relative rotate-[1.5deg] rounded-[34px] bg-lavender/70 p-3 shadow-[0_35px_90px_rgba(108,99,255,0.14)] sm:p-5">
              <ResolutionCard resolution={exampleResolution} messageCount={3} compact />
              <div className="absolute -bottom-7 -left-5 flex max-w-[230px] -rotate-[4deg] items-start gap-3 rounded-2xl border border-ink/8 bg-butter px-4 py-3 shadow-lg sm:-left-10"><Heart size={17} className="mt-0.5 shrink-0 text-ink" fill="currentColor" /><p className="text-sm font-bold leading-5 text-ink">“You’ve got this. I know your mornings.”</p></div>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-ink text-paper">
          <div className="absolute -right-40 top-10 size-[420px] rounded-full bg-indigo/35 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.86fr_1.14fr] lg:items-start lg:gap-20">
              <div>
                <p className="eyebrow text-[#BDB7FF]">Social momentum · preview mode</p>
                <h2 className="mt-5 max-w-[11ch] text-4xl font-extrabold leading-[0.96] tracking-[-0.065em] sm:text-6xl">One resolution can start a chain.</h2>
                <p className="mt-6 max-w-md text-lg leading-8 text-paper/60">The first demo records show the shape of the loop today. The paired strip models what the homepage could feel like once real friends start remixing each other.</p>
                <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-bold text-paper/70"><TrendingUp size={15} className="text-[#BDB7FF]" /> Demo data is labeled, not live traction</div>
              </div>
              <div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-3xl border border-white/10 bg-white/8 p-5"><p className="eyebrow text-paper/45">In the demo</p><p className="mt-5 text-4xl font-extrabold tracking-[-0.06em]">{current.starterResolutions}</p><p className="mt-1 text-sm text-paper/55">starter resolutions</p></div>
                  <div className="rounded-3xl border border-white/10 bg-white/8 p-5"><p className="eyebrow text-paper/45">Already remixed</p><p className="mt-5 text-4xl font-extrabold tracking-[-0.06em]">{current.adaptedResolutions}</p><p className="mt-1 text-sm text-paper/55">adapted examples</p></div>
                  <div className="rounded-3xl border border-[#BDB7FF]/30 bg-[#BDB7FF]/15 p-5"><p className="eyebrow text-[#BDB7FF]">Modeled preview</p><p className="mt-5 text-4xl font-extrabold tracking-[-0.06em]">{modeledPairs}+</p><p className="mt-1 text-sm text-paper/55">paired resolutions</p></div>
                </div>
                <div id="momentum" className="mt-4 rounded-[28px] border border-white/10 bg-white/5 p-6 sm:p-7">
                  <div className="flex items-start justify-between gap-6"><div><p className="eyebrow text-[#BDB7FF]">A friend’s next move</p><h3 className="mt-3 text-2xl font-extrabold tracking-[-0.045em]">Copy the shape. Make it yours.</h3></div><Users size={22} className="text-[#BDB7FF]" /></div>
                  <div className="mt-6 space-y-2">{pairedPreview.map((pair, index) => <Link href={`/pair/${pair.sourceSlug}/${pair.targetSlug}`} key={pair.sourceSlug} className="group flex flex-col gap-2 rounded-2xl bg-white/8 px-4 py-3 text-sm transition hover:-translate-y-0.5 hover:bg-white/15 sm:flex-row sm:items-center sm:justify-between"><span className="font-semibold text-paper/65">{pair.source}</span><span className="hidden text-[#BDB7FF] sm:inline">→</span><span className="font-bold text-paper">{pair.target}</span><span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-paper/35 group-hover:text-[#BDB7FF]">adapt {index + 1} <ArrowRight size={12} /></span></Link>)}</div>
                  <p className="mt-5 text-xs leading-5 text-paper/40">Preview model: {modeledTurns} friend turns across {modeledPairs} paired resolutions. The live demo totals above come from the seeded database; the model is for layout and loop testing only.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-ink/8 bg-white/45">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-24">
              <div><p className="eyebrow text-ink/45">The whole loop</p><h2 className="mt-4 max-w-[10ch] text-4xl font-extrabold leading-[0.98] tracking-[-0.06em] sm:text-5xl">Small enough to actually use.</h2></div>
              <div className="grid gap-4 sm:grid-cols-3">{steps.map(step => <div key={step.number} className="rounded-3xl border border-ink/8 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><span className="eyebrow text-indigo">{step.number}</span><step.icon size={19} className="text-indigo" /></div><h3 className="mt-12 text-xl font-bold tracking-[-0.035em]">{step.title}</h3><p className="mt-3 text-sm leading-6 text-ink/58">{step.body}</p></div>)}</div>
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-20 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:py-28">
          <div><p className="eyebrow text-indigo">No perfect streak required</p><h2 className="mt-4 max-w-[13ch] text-4xl font-extrabold leading-[0.98] tracking-[-0.06em] sm:text-6xl">Your people are part of the plan.</h2></div>
          <div className="max-w-sm pb-1"><p className="text-lg leading-8 text-ink/60">Friends can send an encouragement, make a prediction, or leave a note for the day you want to quit. No sign-up wall. Just a better kind of accountability.</p><Link href="/about" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-indigo hover:underline">See how it works <ArrowRight size={16} /></Link></div>
        </section>
      </main>
      <footer className="border-t border-ink/8 px-5 py-8 text-sm text-ink/45 sm:px-8 lg:px-10"><div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><span>© 2026 Resolutions With Friends</span><div className="flex gap-4"><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/terms" className="hover:text-ink">Terms</Link><Link href="/contact" className="hover:text-ink">Contact</Link></div></div></footer>
    </div>
  );
}
