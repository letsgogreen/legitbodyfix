import {
  bodyCheckPattern,
  bodyCheckReportPath,
  bodyCheckSafetyNote,
  programHref,
  recommendOffer,
  regionLabels,
  type BodyCheckResult,
} from "@/data/body-check";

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

/** Sends the body check report. Returns false when email is not configured. */
export async function sendBodyCheckReportEmail({
  email,
  leadId,
  result,
}: {
  email: string;
  leadId: string;
  result: BodyCheckResult;
}) {
  const apiKey = process.env["RESEND_API_KEY"];
  // Resend's shared onboarding sender only delivers to the account owner, so lead
  // emails need a sender on a verified domain.
  const sender = process.env["LEAD_EMAIL_FROM"];
  if (!apiKey || !sender) {
    console.warn("Body check report skipped: RESEND_API_KEY or LEAD_EMAIL_FROM is not configured.");
    return false;
  }

  const content = bodyCheckPattern(result);
  const offer = recommendOffer(result);
  const reportUrl = absolute(bodyCheckReportPath(result));
  const area = regionLabels[result.region];

  const text = [
    `Your body check (${area}): ${content.title}`,
    "",
    content.short,
    "",
    content.explanation,
    "",
    "Start with these free routines:",
    ...[...content.routines, ...content.guides].map(
      (link) => `- ${link.title}: ${absolute(link.href)}`,
    ),
    "",
    `Your next step: ${offer.headline}`,
    offer.body,
    ...offer.programs.map(
      (program) => `- ${program.title} (${program.meta}): ${absolute(programHref(program))}`,
    ),
    "",
    `See your result again: ${reportUrl}`,
    "",
    bodyCheckSafetyNote,
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#161812;line-height:1.6">
<p style="font-size:11px;letter-spacing:.14em;color:#60635a">LEGITBODYFIX · BODY CHECK · ${escapeHtml(area.toUpperCase())}</p>
<h1 style="font-size:26px;line-height:1.2;margin:8px 0 16px">${escapeHtml(content.title)}</h1>
<p style="font-size:16px"><strong>${escapeHtml(content.short)}</strong></p>
<p>${escapeHtml(content.explanation)}</p>
<h2 style="font-size:18px;margin-top:28px">Start with these free routines</h2>
<ul>${[...content.routines, ...content.guides].map((link) => `<li><a href="${absolute(link.href)}" style="color:#161812">${escapeHtml(link.title)}</a></li>`).join("")}</ul>
<h2 style="font-size:18px;margin-top:28px">${escapeHtml(offer.headline)}</h2>
<p>${escapeHtml(offer.body)}</p>
${offer.programs
  .map(
    (program) =>
      `<p style="border:1px solid #d5d6ca;padding:16px;margin:12px 0"><strong>${escapeHtml(program.title)}</strong><br><span style="color:#60635a">${escapeHtml(program.description)}</span><br><span style="font-size:12px;color:#60635a">${escapeHtml(program.meta)}</span><br><a href="${absolute(programHref(program))}" style="display:inline-block;margin-top:10px;background:#d5fb60;color:#161812;padding:10px 16px;font-weight:bold;text-decoration:none">See price and what's included</a></p>`,
  )
  .join("")}
<p><a href="${reportUrl}" style="color:#161812">See your result again</a></p>
<p style="font-size:12px;color:#60635a;border-top:1px solid #d5d6ca;padding-top:12px;margin-top:28px">${escapeHtml(bodyCheckSafetyNote)}</p>
</div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `body-check-${leadId}-${result.pattern}-${result.intent}`,
    },
    body: JSON.stringify({
      from: sender,
      to: [email],
      subject: `Your body check: ${content.title}`,
      text,
      html,
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Resend rejected body check report (${response.status}): ${detail}`);
  }
  return true;
}
