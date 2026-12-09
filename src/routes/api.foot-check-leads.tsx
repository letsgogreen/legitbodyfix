import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { isCompleteFootCheck, scoreFootCheck } from "@/data/foot-check";

const Submission = z.object({
  emailHash: z.string().regex(/^[a-f0-9]{64}$/),
  answers: z.record(z.string().max(40), z.string().max(40)),
  sourcePath: z.string().startsWith("/").max(500).optional(),
});

export const Route = createFileRoute("/api/foot-check-leads")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
        if (!token) return new Response("Email verification required", { status: 401 });

        let parsed: z.infer<typeof Submission>;
        try {
          parsed = Submission.parse(await request.json());
        } catch {
          return new Response("Invalid request", { status: 400 });
        }
        if (!isCompleteFootCheck(parsed.answers)) {
          return new Response("Incomplete self-check", { status: 400 });
        }

        const { createHash } = await import("node:crypto");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.auth.getUser(token);
        const email = data.user?.email?.trim().toLowerCase();
        if (error || !email || !data.user?.email_confirmed_at) {
          return new Response("Email verification required", { status: 401 });
        }
        if (createHash("sha256").update(email).digest("hex") !== parsed.emailHash) {
          return new Response("Verification email does not match", { status: 403 });
        }

        // The result is always recomputed on the server from the submitted answers.
        const result = scoreFootCheck(parsed.answers);
        const saved = await supabaseAdmin
          .from("foot_check_leads")
          .upsert(
            {
              email,
              pattern: result.pattern,
              bunion: result.bunion,
              answers: parsed.answers,
              source_path: parsed.sourcePath ?? "/foot-check",
              updated_at: new Date().toISOString(),
            },
            { onConflict: "email" },
          )
          .select("id")
          .single();
        if (saved.error) {
          console.error("Foot check lead insert failed", { message: saved.error.message });
          return new Response("Unable to save your result", { status: 503 });
        }

        let emailed = false;
        try {
          const { sendFootCheckReportEmail } = await import("@/lib/foot-check-email.server");
          emailed = await sendFootCheckReportEmail({ email, leadId: saved.data.id, result });
          if (emailed) {
            await supabaseAdmin
              .from("foot_check_leads")
              .update({ report_sent_at: new Date().toISOString() })
              .eq("id", saved.data.id);
          }
        } catch (cause) {
          // The on-page report still works when email delivery fails.
          console.error("Foot check report email failed", {
            message: cause instanceof Error ? cause.message : String(cause),
          });
        }

        // Verified foot-check leads also get the free corrective exercise library.
        const { recipeLibraryCookie } = await import("@/lib/recipe-library-access.server");
        return Response.json(
          { ...result, emailed },
          {
            headers: {
              "Set-Cookie": recipeLibraryCookie(),
              "Cache-Control": "private, no-store",
            },
          },
        );
      },
    },
  },
});
