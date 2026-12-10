import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { getCustomerAccess } from "@/lib/customer-access";
import { getPublicPrograms } from "@/lib/public-programs.functions";
import { firstWeekSteps } from "@/data/onboarding";

type Program = Database["public"]["Tables"]["programs"]["Row"];
type LibraryProgram = Program & { fallbackImageUrl: string | null };

export const Route = createFileRoute("/library/")({ component: LibraryIndex });

function LibraryIndex() {
  const [programs, setPrograms] = useState<LibraryProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const { programIds: ids } = await getCustomerAccess();
      if (!ids.length) { setLoading(false); return; }
      const [{ data, error: programError }, publicPrograms] = await Promise.all([
        supabase.from("programs").select("*").in("id", ids).order("name"),
        getPublicPrograms(),
      ]);
      const fallbackByProgram = new Map(publicPrograms.map((program) => [program.id, program.fallbackImageUrl]));
      if (programError) setError(programError.message);
      else setPrograms((data ?? []).map((program) => ({ ...program, fallbackImageUrl: fallbackByProgram.get(program.id) ?? null })));
      setLoading(false);
    })().catch(() => { setError("Could not load your access. Please try again."); setLoading(false); });
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 py-9 sm:px-5 sm:py-12 lg:px-8 lg:py-20">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">My programs</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-6xl">Your programs</h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">Access your programs and follow each session at your own pace.</p>
      {loading && <div className="mt-12 flex items-center gap-3 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your programs…</div>}
      {error && <p className="mt-10 border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
      {!loading && !error && !programs.length && <section className="mt-12 border border-border bg-card p-7"><h2 className="text-2xl font-extrabold">No programs yet</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Purchases linked to this email will appear here automatically. If you recently purchased, contact support with your receipt.</p><Link to="/" hash="programs" className="mt-5 inline-flex items-center gap-2 text-sm font-bold">Browse programs <ArrowRight className="h-4 w-4" /></Link></section>}
      {!loading && programs.length > 0 && <FirstWeekCard />}
      <div className="mt-9 grid gap-px bg-border sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">{programs.map((program) => <Link key={program.id} to="/library/$programSlug" params={{ programSlug: program.slug }} className="group bg-card p-5 transition-colors hover:bg-secondary sm:p-6"><ProgramArtwork program={program} /><p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground sm:mt-5">{program.duration_label || program.format || "On-demand program"}</p><h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">{program.name}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{program.outcome}</p><span className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-bold sm:mt-6">Open program <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></Link>)}</div>
    </main>
  );
}

function ProgramArtwork({ program }: { program: LibraryProgram }) {
  const sources = [...new Set([program.image_url, program.fallbackImageUrl].filter((value): value is string => Boolean(value)))];
  const [sourceIndex, setSourceIndex] = useState(0);
  const source = sources[sourceIndex];

  return (
    <div className="aspect-[16/9] overflow-hidden bg-secondary">
      {source ? (
        <img
          src={source}
          alt={program.image_alt || `${program.name} session thumbnail`}
          loading="lazy"
          decoding="async"
          onError={() => setSourceIndex((index) => index + 1)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="grid h-full place-items-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">LegitBodyFix program</div>
      )}
    </div>
  );
}

const onboardingDismissedKey = "lbf_first_week_dismissed";

/** Unboxing: a first-week guide for new buyers, until they dismiss it. */
function FirstWeekCard() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      setVisible(localStorage.getItem(onboardingDismissedKey) !== "1");
    } catch {
      setVisible(true);
    }
  }, []);
  if (!visible) return null;
  return (
    <section className="mt-9 border border-foreground bg-card p-6 sm:p-8" aria-labelledby="first-week">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Getting started</p>
          <h2 id="first-week" className="mt-2 text-2xl font-extrabold tracking-tight">Your first week</h2>
        </div>
        <button
          type="button"
          onClick={() => {
            try { localStorage.setItem(onboardingDismissedKey, "1"); } catch { /* storage blocked */ }
            setVisible(false);
          }}
          className="min-h-11 text-sm font-bold underline underline-offset-4"
        >
          Got it, hide this
        </button>
      </div>
      <ol className="mt-5 grid gap-3 sm:grid-cols-3">
        {firstWeekSteps.map((step, index) => (
          <li key={step.title} className="border border-border bg-background p-4">
            <span className="font-mono text-xs font-bold">{String(index + 1).padStart(2, "0")}</span>
            <span className="mt-2 block font-bold">{step.title}</span>
            <span className="mt-1 block text-sm leading-6 text-muted-foreground">{step.body}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
