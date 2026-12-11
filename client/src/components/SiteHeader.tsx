import { ArrowUpRight } from "lucide-react";
import { Link } from "wouter";

export default function SiteHeader() {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
      <Link href="/" className="group flex items-center gap-2.5" aria-label="Resolutions With Friends home">
        <span className="brand-mark" aria-hidden="true"><span /></span>
        <span className="text-[15px] font-bold tracking-[-0.03em] text-ink sm:text-base">Resolutions With Friends</span>
      </Link>
      <nav className="flex items-center gap-2 text-sm font-semibold text-ink/65 sm:gap-5">
        <Link href="/about" className="hidden transition-colors hover:text-ink sm:inline">How it works</Link>
        <Link href="/recover" className="hidden transition-colors hover:text-ink sm:inline">Find my resolution</Link>
        <Link href="/create" className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/70 px-4 py-2 text-ink shadow-sm transition hover:-translate-y-0.5 hover:border-ink/20 hover:bg-white">
          Start one <ArrowUpRight size={15} strokeWidth={2.4} />
        </Link>
      </nav>
    </header>
  );
}
