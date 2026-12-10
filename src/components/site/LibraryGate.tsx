import { Lock } from "lucide-react";

export function libraryAccessHref(next: string) {
  return `/library-access?next=${encodeURIComponent(next)}`;
}

/** Free-signup gate shown in place of locked library content. */
export function LibraryGate({
  next,
  locked,
  className = "",
  id,
}: {
  id?: string;
  next: string;
  locked?: string[];
  className?: string;
}) {
  return (
    <aside
      id={id}
      className={`scroll-mt-24 border border-foreground bg-card p-6 sm:p-8 ${className}`}
    >
      <Lock className="h-5 w-5" aria-hidden="true" />
      <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
        Free member access
      </p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Keep reading for free.</h2>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
        Verify your email once to open the full muscle dictionary, corrective exercise recipes, and
        condition guides. No password, no payment.
      </p>
      {locked && locked.length > 0 ? (
        <ul className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
          {locked.map((item) => (
            <li key={item} className="flex items-center gap-2 text-muted-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      <a
        href={libraryAccessHref(next)}
        className="mt-6 inline-flex min-h-12 items-center rounded-sm bg-accent px-5 text-sm font-bold text-accent-foreground"
      >
        Unlock free access
      </a>
    </aside>
  );
}
