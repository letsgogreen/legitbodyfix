import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function isAdmin(claims: unknown) {
  const adminClaims = claims as { email?: string; app_metadata?: { is_admin?: boolean } };
  return adminClaims.app_metadata?.is_admin === true && adminClaims.email?.trim().toLowerCase() === "thriveinside@protonmail.com";
}

export const getRecipeLibraryLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!isAdmin(context.claims)) throw new Error("Administrator access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin
      .from("recipe_library_leads")
      .select("id,email,created_at,updated_at,source_path")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (result.error) throw new Error(`Lead query failed: ${result.error.message}`);
    return { leads: result.data ?? [] };
  });

export const getFootCheckLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!isAdmin(context.claims)) throw new Error("Administrator access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin
      .from("foot_check_leads")
      .select("id,email,created_at,updated_at,source_path,pattern,bunion,report_sent_at")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (result.error) throw new Error(`Foot check lead query failed: ${result.error.message}`);
    return { leads: result.data ?? [] };
  });

export const getBodyCheckLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!isAdmin(context.claims)) throw new Error("Administrator access required.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = await supabaseAdmin
      .from("body_check_leads")
      .select("id,email,updated_at,source_path,region,pattern,bunion,goal,intent,offer,offer_program,report_sent_at")
      .order("updated_at", { ascending: false })
      .limit(500);
    if (result.error) throw new Error(`Body check lead query failed: ${result.error.message}`);
    return { leads: result.data ?? [] };
  });
