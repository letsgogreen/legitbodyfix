import { type FormEvent, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Dumbbell, Mail, UserRound } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { BodyCheckFigure } from "@/components/site/BodyCheckFigure";
import { supabase } from "@/integrations/supabase/client";
import {
  bodyCheckPattern,
  bodyCheckQuestions,
  bodyCheckSafetyNote,
  isBodyCheckPattern,
  isBodyCheckRegion,
  isCompleteBodyCheck,
  programHref,
  recommendOffer,
  regionLabels,
  scoreBodyCheck,
  type BodyCheckAnswers,
  type BodyCheckIntent,
  type BodyCheckRegion,
  type BodyCheckResult,
} from "@/data/body-check";

type BodyCheckSearch = {
  /** Starts the check with this area already chosen, as in the day-7 re-check email. */
  region?: BodyCheckRegion | undefined;
  verify?: string | undefined;
  a?: string | undefined;
  r?: BodyCheckRegion | undefined;
  p?: string | undefined;
  b?: 1 | undefined;
  i?: BodyCheckIntent | undefined;
  from?: string | undefined;
};

const intents: BodyCheckIntent[] = ["free", "quick", "program", "expert"];

export const Route = createFileRoute("/body-check")({
  validateSearch: (search: Record<string, unknown>): BodyCheckSearch => {
    const r = isBodyCheckRegion(search["r"]) ? search["r"] : undefined;
    const p = typeof search["p"] === "string" ? search["p"] : undefined;
    return {
      region: isBodyCheckRegion(search["region"]) ? search["region"] : undefined,
      verify:
        typeof search["verify"] === "string" && /^[a-f0-9]{64}$/.test(search["verify"])
          ? search["verify"]
          : undefined,
      a: typeof search["a"] === "string" && search["a"].length <= 300 ? search["a"] : undefined,
      r,
      p: r && p && isBodyCheckPattern(r, p) ? p : undefined,
      b: search["b"] === 1 || search["b"] === "1" ? 1 : undefined,
      i: intents.find((intent) => intent === search["i"]),
      from:
        typeof search["from"] === "string" &&
        search["from"].startsWith("/") &&
        search["from"].length <= 300
          ? search["from"]
          : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Free 2-Minute Body Check | LegitBodyFix" },
      {
        name: "description",
        content:
          "Answer a few quick questions about the area you want to improve. See which common movement pattern fits, get free routines, and find the right next step.",
      },
    ],
  }),
  component: BodyCheck,
});

// Answers travel in the verification link as option ids in question order,
// so the link also works when it is opened on another device.
function encodeAnswers(answers: BodyCheckAnswers) {
  const region = isBodyCheckRegion(answers["region"]) ? answers["region"] : undefined;
  return bodyCheckQuestions(region)
    .map((question) => answers[question.id] ?? "")
    .join(".");
}

function decodeAnswers(value: string | undefined): BodyCheckAnswers | null {
  if (!value) return null;
  const parts = value.split(".");
  if (!isBodyCheckRegion(parts[0])) return null;
  const answers: BodyCheckAnswers = {};
  bodyCheckQuestions(parts[0]).forEach((question, index) => {
    if (parts[index]) answers[question.id] = parts[index];
  });
  return isCompleteBodyCheck(answers) ? answers : null;
}

function BodyCheck() {
  const search = Route.useSearch();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="mx-auto max-w-4xl px-5 py-12 sm:py-20">
        {search.verify ? (
          <VerifyAndReport emailHash={search.verify} encoded={search.a} from={search.from} />
        ) : search.r && search.p ? (
          <FullReport
            result={{
              region: search.r,
              pattern: search.p,
              bunion: search.b === 1,
              intent: search.i ?? "free",
              goal: "",
              tried: "",
            }}
          />
        ) : (
          <Quiz from={search.from} region={search.region} />
        )}
        <p className="mt-14 border-t border-border pt-6 text-sm leading-6 text-muted-foreground">
          {bodyCheckSafetyNote}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

function Quiz({
  from,
  region: presetRegion,
}: {
  from?: string | undefined;
  region?: BodyCheckRegion | undefined;
}) {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<BodyCheckAnswers>(
    presetRegion ? { region: presetRegion } : {},
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) headingRef.current?.focus();
    previousStep.current = step;
  }, [step]);

  const region = isBodyCheckRegion(answers["region"]) ? answers["region"] : undefined;
  const questions = bodyCheckQuestions(region);
  const total = questions.length;
  const done = Boolean(region) && step >= total;

  if (step < 0) {
    return (
      <section>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Free · 2 minutes · 8 to 11 questions
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
          Where should you start?
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
          Pick the area you want to improve and answer a few quick questions about how it moves. You
          will see which common pattern fits, the free routines to start with, and the one next step
          that suits how you like to work.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-3">
          {["See your pattern right away", "Get free routines that fit", "One clear next step"].map(
            (item) => (
              <li
                key={item}
                className="flex items-start gap-3 border border-border bg-card p-4 text-sm font-semibold"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {item}
              </li>
            ),
          )}
        </ul>
        <button
          type="button"
          onClick={() => setStep(presetRegion ? 1 : 0)}
          className="mt-10 inline-flex min-h-13 items-center gap-3 rounded-sm bg-accent px-7 py-3 text-sm font-bold text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Start the body check <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="mt-4 text-xs text-muted-foreground">
          Some questions ask you to try a simple movement. Have a wall or counter nearby.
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

  const question = questions[step]!;
  const pictureOptions = question.options.filter((option) => option.visual);
  const textOptions = question.options.filter((option) => !option.visual);
  const choose = (optionId: string) => {
    // Changing the area clears the answers that belonged to the old area.
    const next =
      question.id === "region" && answers["region"] !== optionId
        ? { region: optionId }
        : { ...answers, [question.id]: optionId };
    setAnswers(next);
    setStep(step + 1);
  };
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
          {region ? `${regionLabels[region]} · Question ${step + 1} of ${total}` : "Question 1"}
        </p>
      </div>
      <div className="mt-5 h-1 w-full bg-border" aria-hidden="true">
        <div
          className="h-1 bg-foreground transition-all"
          style={{ width: `${region ? (step / total) * 100 : 0}%` }}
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
      <div role="group" aria-label={question.prompt}>
        {pictureOptions.length > 0 && (
          <div
            className={`mt-8 grid gap-2 sm:gap-3 ${pictureOptions.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}
          >
            {pictureOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={answers[question.id] === option.id}
                onClick={() => choose(option.id)}
                className={`group flex flex-col border p-2 text-left transition-colors hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-4 sm:p-4 ${
                  answers[question.id] === option.id
                    ? "border-foreground bg-secondary"
                    : "border-border bg-card"
                }`}
              >
                <span className="flex aspect-[4/3] items-center justify-center bg-background p-1 sm:p-3 [&>svg]:h-full [&>svg]:w-full">
                  <BodyCheckFigure visual={option.visual!} />
                </span>
                <span className="mt-3 flex flex-1 items-start justify-between gap-2 text-xs font-semibold leading-4 sm:gap-3 sm:text-base sm:leading-5">
                  {option.label}
                  <ArrowRight
                    className="mt-0.5 hidden h-4 w-4 shrink-0 sm:block"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 grid gap-3">
          {textOptions.map((option) => {
            const selected = answers[question.id] === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(option.id)}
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
      </div>
    </section>
  );
}

function ResultPreview({
  answers,
  from,
  onRestart,
}: {
  answers: BodyCheckAnswers;
  from?: string | undefined;
  onRestart: () => void;
}) {
  const result = scoreBodyCheck(answers);
  const content = bodyCheckPattern(result);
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
      const redirect = new URL("/body-check", window.location.origin);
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
        Your pattern · {regionLabels[result.region]}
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
            Get your full report and next step
          </h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-muted-foreground">
            {[
              "Free routines matched to your pattern",
              "The one next step that fits how you want to work",
              "Free member access to the muscle dictionary, routines, and condition guides",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <Check className="mt-1 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                {item}
              </li>
            ))}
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
            <label htmlFor="body-check-email" className="block text-xs font-bold">
              Email address
            </label>
            <input
              id="body-check-email"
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
                share related tips and offers, as described in the{" "}
                <Link to="/privacy" className="font-bold underline">
                  Privacy Policy
                </Link>
                . I can unsubscribe at any time.
              </span>
            </label>
            <div className="absolute -left-[10000px]" aria-hidden="true">
              <label htmlFor="body-check-website">Website</label>
              <input
                id="body-check-website"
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
    "verifying" | "failed" | (BodyCheckResult & { emailed: boolean })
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
        const response = await fetch("/api/body-check-leads", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({ emailHash, answers, sourcePath: from }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Verification failed");
        const result = (await response.json()) as BodyCheckResult & { emailed: boolean };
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
          to="/body-check"
          search={{}}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-sm bg-accent px-5 font-bold text-accent-foreground"
        >
          Retake the body check <ArrowRight className="h-4 w-4" aria-hidden="true" />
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

const linkCard =
  "group flex items-center justify-between gap-4 border border-border bg-card p-5 font-bold hover:border-foreground";

function FullReport({ result }: { result: BodyCheckResult }) {
  const content = bodyCheckPattern(result);
  const offer = recommendOffer(result);
  return (
    <article>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
        Your body check report · {regionLabels[result.region]}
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
          Start with these free routines
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {content.routines.map((routine, index) => (
            <a key={routine.href} href={routine.href} className={linkCard}>
              <span>
                <span className="mr-3 font-mono text-sm">{String(index + 1).padStart(2, "0")}</span>
                {routine.title}
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          ))}
          {content.guides.map((guide) => (
            <a key={guide.href} href={guide.href} className={linkCard}>
              {guide.title}
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Stop any exercise that causes sharp pain or makes symptoms worse the next day.
        </p>
      </section>

      <section className="mt-14" aria-labelledby="next-step">
        <p className="border-t border-foreground/80 pt-5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Your next step
        </p>
        <h2 id="next-step" className="mt-3 text-2xl font-bold sm:text-3xl">
          {offer.headline}
        </h2>
        <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">{offer.body}</p>
        {offer.kind === "expert" && (
          <p className="mt-6 flex max-w-2xl items-start gap-3 border-l-2 border-accent pl-4 text-sm leading-6">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            You are on the early list. There is nothing more to do now.
          </p>
        )}
        {offer.programs.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {offer.programs.map((program, index) => (
              <a
                key={program.slug}
                href={programHref(program)}
                className={`group flex flex-col border bg-card p-7 hover:bg-secondary ${
                  index === 0 ? "border-foreground" : "border-border"
                }`}
              >
                <span className="flex items-start justify-between gap-4">
                  <Dumbbell className="h-6 w-6" aria-hidden="true" />
                  {index === 0 && offer.kind !== "free" && (
                    <span className="bg-accent px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-accent-foreground">
                      Recommended
                    </span>
                  )}
                </span>
                <span className="mt-6 text-2xl font-bold">{program.title}</span>
                <span className="mt-3 flex-1 leading-7 text-muted-foreground">
                  {program.description}
                </span>
                <span className="mt-5 border-t border-border pt-4 font-mono text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  {program.meta}
                </span>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
                  See price and what’s included{" "}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </a>
            ))}
          </div>
        )}
      </section>

      <Link
        to="/body-check"
        search={{}}
        className="mt-12 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
      >
        Check another area <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
