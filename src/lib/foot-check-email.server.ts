import {
  bunionProgram,
  footCheckSafetyNote,
  footPatterns,
  type FootCheckResult,
} from "@/data/foot-check";

const siteUrl = "https://www.legitbodyfix.com";

function escapeHtml(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ||
      character,
  );
}

function absolute(href: string) {
  return `${siteUrl}${href}`;
}

/** Sends the full foot self-check report. Returns false when email is not configured. */
export async function sendFootCheckReportEmail({
  email,
  leadId,
  result,
}: {
  email: string;
  leadId: string;
  result: FootCheckResult;
}) {
  const apiKey = process.env["RESEND_API_KEY"];
  // Resend's shared onboarding sender only delivers to the account owner, so lead
  // emails need a sender on a verified domain.
  const sender = process.env["LEAD_EMAIL_FROM"];
  if (!apiKey || !sender) {
    console.warn("Foot check report skipped: RESEND_API_KEY or LEAD_EMAIL_FROM is not configured.");
    return false;
  }

  const content = footPatterns[result.pattern];
  const programs = result.bunion ? [content.program, bunionProgram] : [content.program];
  const reportUrl = absolute(
    `/foot-check?result=${result.pattern}${result.bunion ? "&bunion=1" : ""}`,
  );

  const text = [
    `Your foot self-check: ${content.title}`,
    "",
    content.short,
    "",
    content.explanation,
    "",
    "Three things to try this week:",
    ...content.tryThis.map((item, index) => `${index + 1}. ${item}`),
    "",
    "Read next:",
    ...content.guides.map((guide) => `- ${guide.title}: ${absolute(guide.href)}`),
    "",
    "Want a guided progression?",
    ...programs.map((program) => `- ${program.title} (${program.meta}): ${absolute(program.href)}`),
    "",
    `See your result again: ${reportUrl}`,
    "",
    footCheckSafetyNote,
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#161812;line-height:1.6">
<p style="font-size:11px;letter-spacing:.14em;color:#60635a">LEGITBODYFIX · FOOT SELF-CHECK</p>
<h1 style="font-size:26px;line-height:1.2;margin:8px 0 16px">${escapeHtml(content.title)}</h1>
<p style="font-size:16px"><strong>${escapeHtml(content.short)}</strong></p>
<p>${escapeHtml(content.explanation)}</p>
<h2 style="font-size:18px;margin-top:28px">Three things to try this week</h2>
<ol>${content.tryThis.map((item) => `<li style="margin-bottom:8px">${escapeHtml(item)}</li>`).join("")}</ol>
<h2 style="font-size:18px;margin-top:28px">Read next</h2>
<ul>${content.guides.map((guide) => `<li><a href="${absolute(guide.href)}" style="color:#161812">${escapeHtml(guide.title)}</a></li>`).join("")}</ul>
<h2 style="font-size:18px;margin-top:28px">Want a guided progression?</h2>
${programs
  .map(
    (program) =>
      `<p style="border:1px solid #d5d6ca;padding:16px;margin:12px 0"><strong>${escapeHtml(program.title)}</strong><br><span style="color:#60635a">${escapeHtml(program.description)}</span><br><span style="font-size:12px;color:#60635a">${escapeHtml(program.meta)}</span><br><a href="${absolute(program.href)}" style="display:inline-block;margin-top:10px;background:#d5fb60;color:#161812;padding:10px 16px;font-weight:bold;text-decoration:none">View program</a></p>`,
  )
  .join("")}
<p><a href="${reportUrl}" style="color:#161812">See your result again</a></p>
<p style="font-size:12px;color:#60635a;border-top:1px solid #d5d6ca;padding-top:12px;margin-top:28px">${escapeHtml(footCheckSafetyNote)}</p>
</div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `foot-check-${leadId}-${result.pattern}`,
    },
    body: JSON.stringify({
      from: sender,
      to: [email],
      subject: `Your foot self-check: ${content.title}`,
      text,
      html,
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Resend rejected foot check report (${response.status}): ${detail}`);
  }
  return true;
}
