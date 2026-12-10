import { ArrowRight, Footprints } from "lucide-react";

export const footCheckConditionSlugs = new Set([
  "high-arch-varus-heel",
  "forefoot-drives-heel",
  "flat-feet",
  "ankle-sprain-recovery",
]);

export function FootCheckCta({ from, className = "" }: { from: string; className?: string }) {
  return (
    <aside className={`border border-foreground bg-card p-6 sm:p-8 ${className}`}>
      <div className="flex items-start gap-4">
        <Footprints className="mt-1 h-6 w-6 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
            Free · 2 minutes
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
            Not sure which foot pattern is yours?
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
            Answer seven quick questions about your arches, heels, shoes, and balance. See your
            pattern right away and get a short routine by email.
          </p>
          <a
            href={`/foot-check?from=${encodeURIComponent(from)}`}
            className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-sm bg-accent px-5 text-sm font-bold text-accent-foreground"
          >
            Take the foot check <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </aside>
  );
}
