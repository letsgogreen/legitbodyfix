import { type FormEvent, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Footprints, Mail } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import {
  bunionProgram,
  footCheckQuestions,
  footCheckSafetyNote,
  footPatterns,
  isCompleteFootCheck,
  isFootPattern,
  scoreFootCheck,
  type FootCheckAnswers,
  type FootCheckResult,
} from "@/data/foot-check";

type FootCheckSearch = {
  verify?: string | undefined;
  a?: string | undefined;
  result?: FootCheckResult["pattern"] | undefined;
  bunion?: 1 | undefined;
  from?: string | undefined;
};

export const Route = createFileRoute("/foot-check")({
  validateSearch: (search: Record<string, unknown>): FootCheckSearch => ({
    verify:
      typeof search["verify"] === "string" && /^[a-f0-9]{64}$/.test(search["verify"])
        ? search["verify"]
        : undefined,
    a: typeof search["a"] === "string" && search["a"].length <= 200 ? search["a"] : undefined,
    result: isFootPattern(search["result"]) ? search["result"] : undefined,
    bunion: search["bunion"] === 1 || search["bunion"] === "1" ? 1 : undefined,
    from:
      typeof search["from"] === "string" &&
      search["from"].startsWith("/") &&
      search["from"].length <= 300
        ? search["from"]
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Free 2-Minute Foot Self-Check | LegitBodyFix" },
      {
        name: "description",
        content:
          "Answer seven quick questions about your arches, heels, shoes, and balance. See which common foot pattern fits, then get a short routine by email.",
      },
    ],
  }),
  component: FootCheck,
});

// Answers travel in the verification link as option ids in question order,
// so the link also works when it is opened on another device.
function encodeAnswers(answers: FootCheckAnswers) {
  return footCheckQuestions.map((question) => answers[question.id] ?? "").join(".");
}

function decodeAnswers(value: string | undefined): FootCheckAnswers | null {
  if (!value) return null;
  const parts = value.split(".");
  const answers: FootCheckAnswers = {};
  footCheckQuestions.forEach((question, index) => {
    if (parts[index]) answers[question.id] = parts[index];
  });
  return isCompleteFootCheck(answers) ? answers : null;
}

function FootCheck() {
  const search = Route.useSearch();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="mx-auto max-w-4xl px-5 py-12 sm:py-20">
        {search.verify ? (
          <VerifyAndReport emailHash={search.verify} encoded={search.a} from={search.from} />
        ) : search.result ? (
          <FullReport result={{ pattern: search.result, bunion: search.bunion === 1 }} />
        ) : (
          <Quiz from={search.from} />
        )}
        <p className="mt-14 border-t border-border pt-6 text-sm leading-6 text-muted-foreground">
          {footCheckSafetyNote}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function Quiz({ from }: { from?: string | undefined }) {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<FootCheckAnswers>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) headingRef.current?.focus();
    previousStep.current = step;
  }, [step]);

  const total = footCheckQuestions.length;
  const done = step >= total;

  if (step < 0) {
    return (
      <section>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Free · 2 minutes · 7 questions
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
          What is your foot pattern?
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
          High arches, flat feet, and ankles that keep rolling each need a different starting point.
          Answer seven quick questions about your arches, heels, shoes, and balance to see which
          common pattern fits you best.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            "See your pattern right away",
            "Get a 3-step routine by email",
            "Find the guides that fit",
          ].map((item) => (
            <li
              key={item}
              className="flex items-start gap-3 border border-border bg-card p-4 text-sm font-semibold"
            >
              <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setStep(0)}
          className="mt-10 inline-flex min-h-13 items-center gap-3 rounded-sm bg-accent px-7 py-3 text-sm font-bold text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Start the foot check <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="mt-4 text-xs text-muted-foreground">
          Have a wall or counter nearby for the balance question.
        </p>
      </section>
    );
  }

  if (done) {
    return (
      <ResultPreview
        answers={answers}
        from={from}
        onRestart={() => {
          setAnswers({});
          setStep(0);
        }}
      />
    );
  }

  const question = footCheckQuestions[step]!;
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <button
          type="button"
          onClick={() => setStep(step - 1)}
          className="inline-flex min-h-11 items-center gap-2 text-sm underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
        </button>
        <p className="font-mono text-xs uppercase tracking-widest">
          Question {step + 1} of {total}
        </p>
      </div>
      <div className="mt-5 h-1 w-full bg-border" aria-hidden="true">
        <div
          className="h-1 bg-foreground transition-all"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-10 max-w-3xl text-3xl font-extrabold tracking-tight outline-none sm:text-5xl"
      >
        {question.prompt}
      </h1>
      <p className="mt-4 text-base leading-7 text-muted-foreground">{question.hint}</p>
      <div className="mt-8 grid gap-3" role="group" aria-label={question.prompt}>
        {question.options.map((option) => {
          const selected = answers[question.id] === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setAnswers({ ...answers, [question.id]: option.id });
                setStep(step + 1);
              }}
              className={`flex min-h-14 items-center justify-between gap-4 border p-5 text-left text-base font-semibold transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-4 ${
                selected ? "border-foreground bg-secondary" : "border-border bg-card"
              }`}
            >
              {option.label}
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ResultPreview({
  answers,
  from,
  onRestart,
}: {
  answers: FootCheckAnswers;
  from?: string | undefined;
  onRestart: () => void;
}) {
  const result = scoreFootCheck(answers);
  const content = footPatterns[result.pattern];
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [retryAt, setRetryAt] = useState(0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accepted || website || state === "sending" || Date.now() < retryAt) return;
    setState("sending");
    try {
      const address = email.trim().toLowerCase();
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(address));
      const emailHash = Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      const redirect = new URL("/foot-check", window.location.origin);
      redirect.searchParams.set("verify", emailHash);
      redirect.searchParams.set("a", encodeAnswers(answers));
      if (from) redirect.searchParams.set("from", from);
      const { error } = await supabase.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: redirect.href, shouldCreateUser: true },
      });
      if (error) throw error;
      setRetryAt(Date.now() + 60_000);
      setState("sent");
    } catch {
      setState("error");
    }
  }

  return (
    <section>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
        Your foot pattern
      </p>
      <h1 className="mt-4 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
        {content.title}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8">{content.short}</p>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
        {content.explanation}
      </p>

      <div className="mt-12 grid gap-8 border border-foreground bg-card p-7 sm:p-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Mail className="h-6 w-6" aria-hidden="true" />
          <h2 className="mt-5 text-2xl font-extrabold tracking-tight">
            Get your full report and 3-step routine
          </h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
            <li className="flex gap-3">
              <Check className="mt-1 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
              Three exercises matched to your pattern
            </li>
            <li className="flex gap-3">
              <Check className="mt-1 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
              The guides to read next
            </li>
            <li className="flex gap-3">
              <Check className="mt-1 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
              Free access to the corrective exercise library
            </li>
          </ul>
        </div>
        {state === "sent" ? (
          <div role="status" className="self-center">
            <p className="text-lg font-bold">Check your inbox.</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Open the link we sent to {email.trim()} to see your full report. Check spam if it does
              not arrive in a minute.
            </p>
            <button
              type="button"
              disabled={Date.now() < retryAt}
              onClick={() => setState("idle")}
              className="mt-4 text-sm font-bold underline disabled:opacity-60"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="foot-check-email" className="block text-xs font-bold">
              Email address
            </label>
            <input
              id="foot-check-email"
              type="email"
              required
              maxLength={320}
              autoComplete="email"
              autoCapitalize="none"
              readOnly={state === "sending"}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setState("idle");
              }}
              placeholder="you@example.com"
              className="mt-2 h-13 w-full border border-border bg-background px-4 text-sm outline-none focus:border-foreground"
            />
            <label className="mt-4 flex gap-3 text-xs leading-5 text-muted-foreground">
              <input
                type="checkbox"
                required
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                I agree that LegitBodyFix may use my email to create an account, send my report, and
                share related tips, as described in the{" "}
                <Link to="/privacy" className="font-bold underline">
                  Privacy Policy
                </Link>
                . I can unsubscribe at any time.
              </span>
            </label>
            <div className="absolute -left-[10000px]" aria-hidden="true">
              <label htmlFor="foot-check-website">Website</label>
              <input
                id="foot-check-website"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
            <button
              type="submit"
              disabled={!accepted || state === "sending"}
              className="mt-6 min-h-13 w-full rounded-sm bg-accent px-5 text-sm font-bold text-accent-foreground disabled:cursor-not-allowed disabled:opacity-60"
            >
              {state === "sending" ? "Sending…" : "Email me my report"}
            </button>
            <p aria-live="polite" className="mt-3 text-sm text-red-700">
              {state === "error" && "We couldn’t send the link. Please try again shortly."}
            </p>
          </form>
        )}
      </div>
      <button
        type="button"
        onClick={onRestart}
        className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retake the check
      </button>
    </section>
  );
}

function VerifyAndReport({
  emailHash,
  encoded,
  from,
}: {
  emailHash: string;
  encoded?: string | undefined;
  from?: string | undefined;
}) {
  const [state, setState] = useState<
    "verifying" | "failed" | (FootCheckResult & { emailed: boolean })
  >("verifying");

  useEffect(() => {
    const controller = new AbortController();
    async function complete() {
      try {
        const answers = decodeAnswers(encoded);
        if (!answers) throw new Error("Missing answers");
        const { hash, search } = window.location;
        if (
          new URLSearchParams(hash.slice(1)).has("error") ||
          new URLSearchParams(search).has("error")
        ) {
          throw new Error("Invalid verification link");
        }
        const { data, error } = await supabase.auth.getSession();
        if (controller.signal.aborted) return;
        if (error || !data.session) throw new Error("Missing verified session");
        const response = await fetch("/api/foot-check-leads", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({ emailHash, answers, sourcePath: from }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Verification failed");
        const result = (await response.json()) as FootCheckResult & { emailed: boolean };
        if (!controller.signal.aborted) setState(result);
      } catch {
        if (!controller.signal.aborted) setState("failed");
      }
    }
    void complete();
    return () => controller.abort();
  }, [emailHash, encoded, from]);

  if (state === "verifying") return <p role="status">Opening your report…</p>;
  if (state === "failed") {
    return (
      <div role="alert" className="border border-border p-6">
        <p className="font-bold">We couldn’t open your report from this link.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          The link may have expired. Take the check again to get a new one. It takes two minutes.
        </p>
        <Link
          to="/foot-check"
          search={{}}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-sm bg-accent px-5 font-bold text-accent-foreground"
        >
          Retake the foot check <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }
  return (
    <>
      <p role="status" className="mb-8 border-l-2 border-accent pl-4 text-sm text-muted-foreground">
        {state.emailed
          ? "Email verified. We also sent a copy of this report to your inbox."
          : "Email verified. Here is your full report."}
      </p>
      <FullReport result={state} />
    </>
  );
}

function FullReport({ result }: { result: FootCheckResult }) {
  const content = footPatterns[result.pattern];
  const programs = result.bunion ? [content.program, bunionProgram] : [content.program];
  return (
    <article>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
        Your foot self-check report
      </p>
      <h1 className="mt-4 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
        {content.title}
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8">{content.short}</p>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
        {content.explanation}
      </p>

      <section className="mt-14">
        <h2 className="border-t border-foreground/80 pt-5 text-2xl font-bold sm:text-3xl">
          Three things to try this week
        </h2>
        <ol className="mt-6 space-y-4">
          {content.tryThis.map((item, index) => (
            <li key={item} className="flex gap-4 border border-border bg-card p-5">
              <span className="font-mono text-sm font-bold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="leading-7">{item}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Stop any exercise that causes sharp pain or makes symptoms worse the next day.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="border-t border-foreground/80 pt-5 text-2xl font-bold sm:text-3xl">
          Read next
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {content.guides.map((guide) => (
            <a
              key={guide.href}
              href={guide.href}
              className="group flex items-center justify-between gap-4 border border-border bg-card p-5 font-bold hover:border-foreground"
            >
              {guide.title}
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          ))}
          <a
            href="/recipes"
            className="group flex items-center justify-between gap-4 border border-border bg-card p-5 font-bold hover:border-foreground"
          >
            Corrective exercise library
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="border-t border-foreground/80 pt-5 text-2xl font-bold sm:text-3xl">
          Want a guided progression?
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {programs.map((program) => (
            <a
              key={program.href}
              href={program.href}
              className="group flex flex-col border border-foreground bg-card p-7 hover:bg-secondary"
            >
              <Footprints className="h-6 w-6" aria-hidden="true" />
              <span className="mt-6 text-2xl font-bold">{program.title}</span>
              <span className="mt-3 flex-1 leading-7 text-muted-foreground">
                {program.description}
              </span>
              <span className="mt-5 border-t border-border pt-4 font-mono text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                {program.meta}
              </span>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
                View program{" "}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </a>
          ))}
        </div>
      </section>
    </article>
  );
}
