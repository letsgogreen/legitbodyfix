import { type FormEvent, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getRecipeLibraryPreview } from "@/lib/recipes.functions";

// Only send people back to library pages on this site.
function safeNext(value: unknown) {
  if (typeof value !== "string" || value.length > 300 || value.startsWith("//")) return undefined;
  return /^\/(?:recipes|muscles|conditions|knowledge\.html)(?:[/?#]|$)/.test(value) ? value : undefined;
}

export const Route = createFileRoute("/library-access")({
  validateSearch: (search: Record<string, unknown>): { next?: string | undefined; verify?: string | undefined } => ({
    next: safeNext(search["next"]),
    verify:
      typeof search["verify"] === "string" && /^[a-f0-9]{64}$/.test(search["verify"])
        ? search["verify"]
        : undefined,
  }),
  loader: () => getRecipeLibraryPreview(),
  head: () => ({
    meta: [
      { title: "Free Member Library Access | LegitBodyFix" },
      {
        name: "description",
        content:
          "Open the full muscle dictionary, corrective exercise recipes, and condition guides for free with your email.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LibraryAccess,
});

const libraryParts = [
  {
    title: "Muscle dictionary",
    body: "Origins, insertions, actions, and how each muscle works with its synergists, antagonists, and stabilizers.",
  },
  {
    title: "Corrective exercise recipes",
    body: "Step-by-step strategies for mobility, control, and movement preparation, linked to the muscles involved.",
  },
  {
    title: "Condition guides",
    body: "Plain-language guides to common posture patterns and musculoskeletal conditions, from flat feet to forward head posture.",
  },
];

function LibraryAccess() {
  const { verify, next } = Route.useSearch();
  const preview = Route.useLoaderData();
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
      const redirect = new URL("/library-access", window.location.origin);
      redirect.searchParams.set("verify", emailHash);
      if (next) redirect.searchParams.set("next", next);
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
    <main className="min-h-screen bg-[#f5f3eb] px-5 py-8 text-[#161812] sm:px-8 lg:px-[5%]">
      <header className="mx-auto flex max-w-[1400px] items-center justify-between border-b border-[#d5d6ca] pb-7">
        <Link to="/" className="text-base font-black tracking-[-0.04em]">
          LEGITBODYFIX
        </Link>
        <span className="font-mono text-[10px] tracking-[0.14em] text-[#60635a]">
          LIBRARY ACCESS
        </span>
      </header>
      <section className="mx-auto max-w-[1140px] py-14 lg:py-20">
        <p className="flex items-center justify-center gap-2 text-center font-mono text-[10px] tracking-[0.15em] text-[#60635a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#607b1d]" /> FREE MEMBER ACCESS
        </p>
        <h1 className="mt-6 text-center text-4xl font-extrabold leading-[0.98] tracking-[-0.055em] sm:text-6xl">
          Unlock the full
          <br />
          <span className="bg-[linear-gradient(transparent_56%,#d5fb60_56%,#d5fb60_93%,transparent_93%)]">
            movement library. Free.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-center text-base leading-7 text-[#60635a] sm:text-lg">
          One free sign-up opens all three: the muscle dictionary, corrective exercise recipes,
          and condition guides. Verify your email once. No password, no payment.
        </p>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="min-w-0">
            <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-[#60635a]">
              WHAT YOU UNLOCK
            </p>
            <ul className="grid gap-3">
              {libraryParts.map((part, index) => (
                <li
                  key={part.title}
                  className="border border-border bg-card p-5 text-foreground shadow-[6px_6px_0_#e0e5d3]"
                >
                  <span className="font-mono text-[10px] font-bold text-[#60635a]">0{index + 1}</span>
                  <h3 className="mt-2 text-lg font-extrabold">{part.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-[#60635a]">{part.body}</p>
                </li>
              ))}
            </ul>
            {preview ? (
              <p className="mt-4 text-xs text-[#60635a]">
                Featured recipe: <strong className="text-[#161812]">{preview.title}</strong>
              </p>
            ) : null}
          </div>

          <section className="border border-[#b8bbaa] bg-[#fffef9] p-7 sm:p-10">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#60635a]">
              FREE · TAKES ONE MINUTE
            </p>
            <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.04em]">
              Get free access.
            </h2>
            <p className="mt-4 text-sm leading-6 text-[#60635a]">
              Enter your email and open the link we send you. Access lasts 30 days on this device;
              sign in again any time.
            </p>
            {verify ? (
              <VerifyLibraryEmail key={verify} emailHash={verify} next={next} />
            ) : (
              <form className="mt-7" onSubmit={submit}>
                <label htmlFor="library-access-email" className="block text-xs font-bold">
                  Email address
                </label>
                <input
                  id="library-access-email"
                  type="email"
                  required
                  maxLength={320}
                  autoComplete="email"
                  autoCapitalize="none"
                  readOnly={state === "sending"}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setRetryAt(0);
                    setState("idle");
                  }}
                  placeholder="Your email address"
                  className="mt-2 h-13 w-full border border-[#a1a595] bg-[#fffef9] px-4 text-sm outline-none focus:border-[#161812]"
                />
                <label className="mt-4 flex gap-3 text-xs leading-5 text-[#60635a]">
                  <input
                    type="checkbox"
                    required
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#607b1d]"
                  />
                  <span>
                    I agree that LegitBodyFix may use my email to create an account and provide
                    library access and send related tips, as described in the{" "}
                    <Link to="/privacy" className="font-bold underline">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                <div className="absolute -left-[10000px]" aria-hidden="true">
                  <label htmlFor="library-access-website">Website</label>
                  <input
                    id="library-access-website"
                    value={website}
                    onChange={(event) => setWebsite(event.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!accepted || state === "sending"}
                  className="mt-6 min-h-13 w-full border border-[#161812] bg-[#d5fb60] px-5 text-sm font-bold hover:bg-[#c4ed42] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {state === "sending"
                    ? "Sending…"
                    : state === "sent"
                      ? "Resend verification link"
                      : "Email me a verification link"}
                </button>
                <p
                  aria-live="polite"
                  className={`mt-3 text-sm ${state === "error" ? "text-red-700" : "text-[#60635a]"}`}
                >
                  {state === "error" &&
                    "We couldn’t send a verification link. Please try again shortly."}
                  {state === "sent" &&
                    "Check your inbox and spam folder. Open the link to access the library. You can request another link after one minute."}
                </p>
              </form>
            )}
          </section>
        </div>
      </section>
      <footer className="mx-auto flex max-w-[1400px] justify-between border-t border-[#d5d6ca] py-6 text-xs text-[#60635a]">
        <span className="font-black text-[#161812]">LEGITBODYFIX</span>
        <span>Free member library</span>
      </footer>
    </main>
  );
}

function VerifyLibraryEmail({ emailHash, next }: { emailHash: string; next?: string | undefined }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function completeVerification() {
      try {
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
        const response = await fetch("/api/recipe-library-leads", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({ emailHash, sourcePath: next }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Verification failed");
        if (!controller.signal.aborted) window.location.replace(next ?? "/recipes");
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void completeVerification();
    return () => controller.abort();
  }, [emailHash, next]);

  return (
    <div className="mt-7 space-y-4 text-sm">
      <p role="status">
        {failed
          ? "We couldn’t complete verification. Request a new email link."
          : "Verifying your email…"}
      </p>
      {failed && (
        <Link to="/library-access" search={{}} className="font-bold underline">
          Request a new link
        </Link>
      )}
    </div>
  );
}
