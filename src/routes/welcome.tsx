import { type FormEvent, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Mail, Play } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { supabase } from "@/integrations/supabase/client";
import {
  findOnboardingProgram,
  firstWeekSteps,
  nextProgramHref,
  recheckHref,
  type OnboardingProgram,
} from "@/data/onboarding";

export const Route = createFileRoute("/welcome")({
  validateSearch: (search: Record<string, unknown>): { program?: string | undefined } => ({
    program:
      typeof search["program"] === "string" && findOnboardingProgram(search["program"])
        ? search["program"]
        : undefined,
  }),
  head: () => ({
    meta: [{ title: "Welcome — LegitBodyFix" }, { name: "robots", content: "noindex" }],
  }),
  component: Welcome,
});

function Welcome() {
  const { program: slug } = Route.useSearch();
  const program = findOnboardingProgram(slug);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="mx-auto max-w-4xl px-5 py-12 sm:py-20">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground">
          <Check className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-8 font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Payment received · Welcome
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
          {program ? `You're in. Let's start ${program.title}.` : "You're in. Let's get started."}
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
          Your session is in your private library. Here is the simplest way to get the most out of
          your first week.
        </p>

        <OpenLibrary program={program} />

        <section className="mt-14">
          <h2 className="border-t border-foreground/80 pt-5 text-2xl font-bold sm:text-3xl">
            Your first week
          </h2>
          <ol className="mt-6 space-y-4">
            {firstWeekSteps.map((step, index) => (
              <li key={step.title} className="flex gap-4 border border-border bg-card p-5">
                <span className="font-mono text-sm font-bold">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="block font-bold">{step.title}</span>
                  <span className="mt-1 block leading-7 text-muted-foreground">{step.body}</span>
                  {index === 0 && program && (
                    <span className="mt-3 block border-l-2 border-accent pl-4 text-sm leading-6">
                      <strong>Your quick check: </strong>
                      {program.baseline}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14">
          <h2 className="border-t border-foreground/80 pt-5 text-2xl font-bold sm:text-3xl">
            What happens next
          </h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["Today", "A welcome email with these steps and your library link."],
              [
                "Day 2",
                "Three common first-week mistakes, and free routines for between sessions.",
              ],
              ["Day 7", "Repeat your quick check and retake the body check to see what changed."],
            ].map(([when, what]) => (
              <li key={when} className="border border-border bg-card p-5">
                <span className="font-mono text-xs font-bold uppercase tracking-widest">
                  {when}
                </span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">{what}</span>
              </li>
            ))}
          </ol>
          {program && (
            <p className="mt-4 text-sm text-muted-foreground">
              Want to compare now and later?{" "}
              <a href={recheckHref(program)} className="font-bold text-foreground underline">
                Take the body check today
              </a>{" "}
              and retake it on day 7.
            </p>
          )}
        </section>

        {program && (
          <section className="mt-14">
            <p className="border-t border-foreground/80 pt-5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Later, when you are ready
            </p>
            <a
              href={nextProgramHref(program)}
              className="group mt-4 flex flex-col border border-border bg-card p-7 hover:border-foreground"
            >
              <span className="text-xl font-bold">{program.next.title}</span>
              <span className="mt-2 leading-7 text-muted-foreground">{program.next.why}</span>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold">
                See what’s included{" "}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </a>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function OpenLibrary({ program }: { program: OnboardingProgram | undefined }) {
  const target = program ? `/library/${program.slug}` : "/library";
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    try {
      setEmail(sessionStorage.getItem("lbf_checkout_email") ?? "");
    } catch {
      // Storage can be blocked; the visitor types the email instead.
    }
    try {
      void supabase.auth
        .getSession()
        .then(({ data }) => setSignedIn(Boolean(data.session)))
        .catch(() => setSignedIn(false));
    } catch {
      // Auth unavailable: fall back to the sign-in form.
      setSignedIn(false);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: new URL(target, window.location.origin).href,
          shouldCreateUser: true,
        },
      });
      if (error) throw error;
      setState("sent");
    } catch {
      setState("error");
    }
  }

  return (
    <section className="mt-12 border border-foreground bg-card p-7 sm:p-10">
      <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
        <Play className="h-6 w-6" aria-hidden="true" /> Open your session
      </h2>
      {signedIn ? (
        <>
          <p className="mt-3 leading-7 text-muted-foreground">
            You are signed in. If the session does not appear yet, wait a few seconds and refresh.
          </p>
          <a
            href={target}
            className="mt-6 inline-flex min-h-13 items-center gap-3 rounded-sm bg-accent px-7 text-sm font-bold text-accent-foreground"
          >
            Start my first session <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </>
      ) : state === "sent" ? (
        <p role="status" className="mt-3 leading-7">
          <Mail className="mr-2 inline h-4 w-4" aria-hidden="true" />
          Check your inbox. The link we sent to <strong>{email.trim()}</strong> opens your session.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3">
          <p className="leading-7 text-muted-foreground">
            Use the same email as your payment. We will send a one-tap sign-in link. No password
            needed.
          </p>
          <label htmlFor="welcome-email" className="mt-6 block text-xs font-bold">
            Email used at checkout
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="welcome-email"
              type="email"
              required
              maxLength={320}
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setState("idle");
              }}
              placeholder="you@example.com"
              className="h-13 w-full border border-border bg-background px-4 text-sm outline-none focus:border-foreground sm:flex-1"
            />
            <button
              type="submit"
              disabled={state === "sending"}
              className="min-h-13 rounded-sm bg-accent px-6 text-sm font-bold text-accent-foreground disabled:opacity-60"
            >
              {state === "sending" ? "Sending…" : "Send my sign-in link"}
            </button>
          </div>
          <p aria-live="polite" className="mt-3 text-sm text-red-700">
            {state === "error" && "We couldn’t send the link. Please try again shortly."}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Already have a password?{" "}
            <a href={`/login?next=${encodeURIComponent(target)}`} className="font-bold underline">
              Log in
            </a>
          </p>
        </form>
      )}
    </section>
  );
}
