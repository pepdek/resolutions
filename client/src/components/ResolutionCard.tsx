import { ArrowUpRight, Check, Heart } from "lucide-react";
import { Link } from "wouter";

export type ResolutionSummary = {
  slug: string;
  creatorName: string;
  title: string;
  description: string | null;
  minimumBehavior: string;
  frequency: string;
  startDate: Date | string;
  endDate: Date | string;
  cadence: "weekly" | "monthly";
  status: "active" | "behind" | "restarting" | "completed";
};

type ResolutionCardProps = {
  resolution: ResolutionSummary;
  messageCount?: number;
  compact?: boolean;
};

function dateValue(date: Date | string) {
  const value = typeof date === "string" ? date : date.toISOString();
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function progressFor(resolution: ResolutionSummary) {
  if (resolution.status === "completed") return 100;
  const start = new Date(resolution.startDate).getTime();
  const end = new Date(resolution.endDate).getTime();
  const now = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 12;
  return Math.max(8, Math.min(96, Math.round(((now - start) / (end - start)) * 100)));
}

export default function ResolutionCard({ resolution, messageCount = 0, compact = false }: ResolutionCardProps) {
  const progress = progressFor(resolution);
  const status = resolution.status === "restarting" ? "Restarting with care" : resolution.status === "behind" ? "Finding the rhythm" : resolution.status === "completed" ? "Completed" : "In motion";

  return (
    <article className={`resolution-card relative overflow-hidden rounded-[28px] border border-ink/10 bg-white shadow-[0_24px_70px_rgba(23,23,23,0.12)] ${compact ? "p-6" : "p-7 sm:p-9"}`}>
      <div className="absolute inset-y-0 left-0 w-1.5 bg-indigo" />
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow text-indigo">{status}</p>
          <p className="mt-2 text-sm font-medium text-ink/55">{resolution.creatorName}&apos;s resolution</p>
        </div>
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender text-indigo"><Heart size={17} fill="currentColor" /></div>
      </div>
      <h2 className={`${compact ? "text-2xl" : "text-3xl sm:text-[2.5rem]"} max-w-[15ch] font-extrabold leading-[1.02] tracking-[-0.055em] text-ink`}>{resolution.title}</h2>
      <p className="mt-4 max-w-[38ch] text-[15px] leading-6 text-ink/60">{resolution.minimumBehavior} · {resolution.frequency}</p>
      <div className="mt-8 border-t border-ink/8 pt-5">
        <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-ink/45">
          <span>{dateValue(resolution.startDate)}</span><span>{dateValue(resolution.endDate)}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-lavender"><div className="h-full rounded-full bg-indigo transition-all duration-500" style={{ width: `${progress}%` }} /></div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink/70"><Check size={15} className="text-indigo" /> {messageCount} friend{messageCount === 1 ? "" : "s"} supporting</span>
          {!compact && <Link href={`/r/${resolution.slug}/message`} className="inline-flex items-center gap-1 text-sm font-bold text-indigo hover:underline">Add a note <ArrowUpRight size={15} /></Link>}
        </div>
      </div>
    </article>
  );
}
