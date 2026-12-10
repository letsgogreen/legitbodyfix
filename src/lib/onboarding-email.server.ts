import {
  commonMistakes,
  findOnboardingProgram,
  firstWeekSteps,
  nextProgramHref,
  recheckHref,
  type OnboardingProgram,
} from "@/data/onboarding";

const siteUrl = "https://www.legitbodyfix.com";
const day = 24 * 60 * 60 * 1000;

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ||
      character,
  );
}

const absolute = (href: string) => `${siteUrl}${href}`;

type Email = {
  key: "d0" | "d2" | "d7";
  delayDays: number;
  subject: string;
  text: string;
  html: string;
};

function wrap(eyebrow: string, title: string, inner: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#161812;line-height:1.6">
<p style="font-size:11px;letter-spacing:.14em;color:#60635a">LEGITBODYFIX · ${escapeHtml(eyebrow)}</p>
<h1 style="font-size:26px;line-height:1.2;margin:8px 0 16px">${escapeHtml(title)}</h1>
${inner}
<p style="font-size:12px;color:#60635a;border-top:1px solid #d5d6ca;padding-top:12px;margin-top:28px">Educational content only, not medical advice. Stop any exercise that causes sharp pain and see a clinician if symptoms keep getting worse.</p>
</div>`;
}

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;margin-top:10px;background:#d5fb60;color:#161812;padding:10px 16px;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a>`;

export function onboardingEmails(program: OnboardingProgram): Email[] {
  const welcome = absolute(`/welcome?program=${program.slug}`);
  const library = absolute(`/library/${program.slug}`);
  const recheck = absolute(recheckHref(program));
  const next = absolute(nextProgramHref(program));

  return [
    {
      key: "d0",
      delayDays: 0,
      subject: `You're in: how to start ${program.title}`,
      text: [
        `Welcome to ${program.title}.`,
        "",
        "Your first week in three steps:",
        ...firstWeekSteps.map((step, index) => `${index + 1}. ${step.title}: ${step.body}`),
        "",
        `Your starting-point check: ${program.baseline}`,
        "",
        `Open your session (sign in with the email you used at checkout): ${library}`,
        `Your getting-started page: ${welcome}`,
      ].join("\n"),
      html: wrap(
        "WELCOME",
        `You're in. Here is how to start ${program.title}.`,
        `<ol>${firstWeekSteps.map((step) => `<li style="margin-bottom:10px"><strong>${escapeHtml(step.title)}</strong><br>${escapeHtml(step.body)}</li>`).join("")}</ol>
<p style="border:1px solid #d5d6ca;padding:16px"><strong>Your starting-point check</strong><br>${escapeHtml(program.baseline)}</p>
<p>Sign in with the email you used at checkout.<br>${button(library, "Open my session")}</p>
<p><a href="${welcome}" style="color:#161812">Your getting-started page</a></p>`,
      ),
    },
    {
      key: "d2",
      delayDays: 2,
      subject: "Three common mistakes in the first week",
      text: [
        `A quick check-in on ${program.title}. These three habits make the biggest difference:`,
        "",
        ...commonMistakes.map((item, index) => `${index + 1}. ${item.title}: ${item.body}`),
        "",
        "Free routines to use between sessions:",
        ...program.routines.map((routine) => `- ${routine.title}: ${absolute(routine.href)}`),
        "",
        `Open your session: ${library}`,
      ].join("\n"),
      html: wrap(
        "DAY 2",
        "Three common mistakes in the first week",
        `<p>A quick check-in on ${escapeHtml(program.title)}. These three habits make the biggest difference:</p>
<ol>${commonMistakes.map((item) => `<li style="margin-bottom:10px"><strong>${escapeHtml(item.title)}</strong><br>${escapeHtml(item.body)}</li>`).join("")}</ol>
<h2 style="font-size:18px;margin-top:28px">Free routines between sessions</h2>
<ul>${program.routines.map((routine) => `<li><a href="${absolute(routine.href)}" style="color:#161812">${escapeHtml(routine.title)}</a></li>`).join("")}</ul>
${button(library, "Open my session")}`,
      ),
    },
    {
      key: "d7",
      delayDays: 7,
      subject: "One week in: what changed?",
      text: [
        `It has been a week since you started ${program.title}. Time to compare.`,
        "",
        `1. Repeat your starting-point check: ${program.baseline}`,
        `2. Retake the 2-minute body check to see where you are now: ${recheck}`,
        "3. Reply to this email and tell us what changed, even if it was nothing. We read every reply.",
        "",
        `When you are ready for the next step: ${program.next.title}. ${program.next.why}`,
        next,
      ].join("\n"),
      html: wrap(
        "DAY 7",
        "One week in: what changed?",
        `<p>It has been a week since you started ${escapeHtml(program.title)}. Time to compare.</p>
<ol>
<li style="margin-bottom:10px"><strong>Repeat your starting-point check</strong><br>${escapeHtml(program.baseline)}</li>
<li style="margin-bottom:10px"><strong>Retake the 2-minute body check</strong><br>${button(recheck, "Retake the body check")}</li>
<li style="margin-bottom:10px"><strong>Reply and tell us what changed</strong><br>Even if it was nothing. We read every reply.</li>
</ol>
<h2 style="font-size:18px;margin-top:28px">When you are ready for the next step</h2>
<p style="border:1px solid #d5d6ca;padding:16px"><strong>${escapeHtml(program.next.title)}</strong><br><span style="color:#60635a">${escapeHtml(program.next.why)}</span><br>${button(next, "See what's included")}</p>`,
      ),
    },
  ];
}

/**
 * Starts the first-week email sequence for a paid order: day 0 now, days 2 and 7 scheduled
 * in Resend. Runs once per order. Never throws; a failure must not undo a captured payment.
 */
export async function startPurchaseOnboarding({
  orderId,
  email,
  programSlug,
}: {
  orderId: string;
  email: string;
  programSlug: string;
}) {
  try {
    const program = findOnboardingProgram(programSlug);
    const apiKey = process.env["RESEND_API_KEY"];
    const sender = process.env["LEAD_EMAIL_FROM"];
    if (!program) return;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const claimed = await supabaseAdmin
      .from("purchase_onboarding")
      .insert({ order_id: orderId, email: email.trim().toLowerCase(), program_slug: program.slug })
      .select("id")
      .maybeSingle();
    // A duplicate order id means this order's sequence already started.
    if (claimed.error || !claimed.data) return;
    if (!apiKey || !sender) {
      console.warn(
        "Purchase onboarding emails skipped: RESEND_API_KEY or LEAD_EMAIL_FROM is not configured.",
      );
      return;
    }

    const now = Date.now();
    const scheduled: Record<string, string | null> = {};
    for (const message of onboardingEmails(program)) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `onboarding-${orderId}-${message.key}`,
        },
        body: JSON.stringify({
          from: sender,
          to: [email],
          subject: message.subject,
          text: message.text,
          html: message.html,
          ...(message.delayDays
            ? { scheduled_at: new Date(now + message.delayDays * day).toISOString() }
            : {}),
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) {
        console.error("Onboarding email rejected", { key: message.key, status: response.status });
        scheduled[message.key] = null;
        continue;
      }
      const sent = (await response.json()) as { id?: string };
      scheduled[message.key] = sent.id ?? null;
    }
    await supabaseAdmin
      .from("purchase_onboarding")
      .update({
        d0_email_id: scheduled["d0"] ?? null,
        d2_email_id: scheduled["d2"] ?? null,
        d7_email_id: scheduled["d7"] ?? null,
        emails_queued_at: new Date().toISOString(),
      })
      .eq("id", claimed.data.id);
  } catch (cause) {
    console.error("Purchase onboarding failed", {
      message: cause instanceof Error ? cause.message : String(cause),
    });
  }
}
