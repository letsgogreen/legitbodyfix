import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { normalizeRecipeBlocks } from "@/lib/recipe-blocks";
import { RECIPE_MUSCLE_COLUMNS, type RecipeMuscleEntry } from "@/lib/recipe-muscle-dictionary";
import { recipeSectionMuscles } from "@/lib/recipe-muscle-sections";
import { patternConnectionsFor, selectPatternConnections } from "@/data/recipe-pattern-connections";

function publicClient() {
  return createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

export type RecipeMuscleLink = {
  id: string;
  name: string;
  group: string | null;
  role: "tight" | "weak";
  available: boolean;
};

const CANONICAL_RECIPE_MUSCLES: Record<string, Array<{ id: string; name: string; group: string; role: RecipeMuscleLink["role"] }>> = {
  "feet-turn-out": [
    { id: "gastrocnemius", name: "Gastrocnemius", group: "Posterior lower leg", role: "tight" },
    { id: "biceps-femoris", name: "Biceps femoris", group: "Posterior thigh", role: "tight" },
    { id: "semimembranosus", name: "Semimembranosus", group: "Posterior thigh", role: "weak" },
    { id: "semitendinosus", name: "Semitendinosus", group: "Posterior thigh", role: "weak" },
    { id: "gastrocnemius", name: "Gastrocnemius", group: "Posterior lower leg", role: "weak" },
  ],
};

const RECIPE_COLUMNS =
  "id,slug,title,goal,summary,instructions,content_blocks,regions,movement_functions,symptoms_goals,progression_level,dosage,session_minutes,assessment_clues,safety_notes,evidence,equipment,image_url,image_alt,last_reviewed_at";

/** Region filtering happens before the limit, unlike the homepage's curated list. */
export const listRegionRecipes = createServerFn({ method: "GET" })
  .validator((input) => z.object({ region: z.enum(["head-neck", "shoulder-arm", "spine-rib-cage", "hip-pelvis", "knee", "ankle-foot"]) }).parse(input))
  .handler(async ({ data: input }) => {
    try {
      const regions = input.region === "spine-rib-cage" ? ["spine-rib-cage", "spine-ribs"] : [input.region];
      const { data, error } = await publicClient().from("recipes")
        .select("slug,title,summary,goal")
        .eq("published", true)
        .overlaps("regions", regions)
        .order("featured_rank", { ascending: true, nullsFirst: false })
        .order("title")
        .limit(24)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) return { recipes: [], failed: true };
      return { recipes: data ?? [], failed: false };
    } catch {
      return { recipes: [], failed: true };
    }
  });

/** Full guides are read only after the library access check. */
export const getPublishedRecipe = createServerFn({ method: "GET" })
  .validator((input) => z.object({ slug: z.string().min(1) }).parse(input))
  .handler(async ({ data: input }) => {
    const { requireRecipeLibraryAccess } = await import("./recipe-library-access.server");
    await requireRecipeLibraryAccess();
    return readPublishedRecipe(input.slug);
  });

export const getPublishedProgramRecipe = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((input) => z.object({ slug: z.string().min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: auth } = await context.supabase.auth.getUser();
    if (!auth.user?.email || !auth.user.email_confirmed_at) return null;
    return readPublishedRecipe(data.slug);
  });

async function readPublishedRecipe(recipeSlug: string) {
    const supabase = publicClient();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data, error } = await supabaseAdmin
      .from("recipes")
      .select(RECIPE_COLUMNS)
      .eq("slug", recipeSlug)
      .eq("published", true)
      .maybeSingle();

    if (error) {
      console.error("getPublishedRecipe failed:", error.message);
      return null;
    }
    if (!data) return null;

    // Only links where BOTH the recipe and the muscle are published are visible to anon.
    const { data: linkRows, error: linkError } = await supabase
      .from("recipe_muscles")
      .select("role,muscle_id,muscles(id,name,anatomical_group,published)")
      .eq("recipe_id", data.id);

    if (linkError) console.error("recipe_muscles read failed:", linkError.message);

    let muscles: RecipeMuscleLink[] = (linkRows ?? [])
      .map((row) => {
        const muscle = row.muscles as unknown as {
          id: string;
          name: string;
          anatomical_group: string | null;
        } | null;
        if (!muscle) return null;
        return {
          id: muscle.id,
          name: muscle.name,
          group: muscle.anatomical_group,
          role: row.role as "tight" | "weak",
          available: true,
        };
      })
      .filter((row): row is RecipeMuscleLink => row !== null)
      .sort((a, b) => a.name.localeCompare(b.name));

    const canonical = CANONICAL_RECIPE_MUSCLES[recipeSlug] ?? [];
    if (canonical.length) {
      const canonicalNames = [...new Set(canonical.map((item) => item.name))];
      const { data: canonicalRows, error: canonicalError } = await supabase
        .from("muscles")
        .select("id,name,anatomical_group")
        .eq("published", true)
        .in("name", canonicalNames);
      if (canonicalError) {
        console.error("canonical recipe muscles read failed:", canonicalError.message);
      } else {
        const byName = new Map((canonicalRows ?? []).map((muscle) => [muscle.name.toLowerCase(), muscle]));
        const fallbackLinks = canonical.map((item) => {
          const muscle = byName.get(item.name.toLowerCase());
          return {
            id: muscle?.id ?? item.id,
            name: muscle?.name ?? item.name,
            group: muscle?.anatomical_group ?? item.group,
            role: item.role,
            available: Boolean(muscle),
          };
        });
        muscles = [...new Map([...muscles, ...fallbackLinks].map((muscle) => [`${muscle.id}:${muscle.role}`, muscle])).values()]
          .sort((a, b) => a.name.localeCompare(b.name));
      }
    }

    const { slug, ...rest } = data;
    const dictionaryIds = [...new Set(normalizeRecipeBlocks(data.content_blocks).flatMap((block) => block.type === "toggle" ? block.muscleIds ?? [] : []))];
    // Public reads never expose draft dictionary content, including to logged-in admins.
    const dictionaryResult = dictionaryIds.length
      ? await supabase.from("muscles").select(RECIPE_MUSCLE_COLUMNS).eq("published", true).in("id", dictionaryIds)
      : { data: [], error: null };
    if (dictionaryResult.error) console.error("recipe dictionary read failed:", dictionaryResult.error.message);
    const sections = recipeSectionMuscles(normalizeRecipeBlocks(data.content_blocks));
    if (sections.managedRoles.size) {
      const entries = (dictionaryResult.data ?? []) as unknown as RecipeMuscleEntry[];
      muscles = [...muscles.filter((entry) => !sections.managedRoles.has(entry.role)), ...sections.links.flatMap((link) => {
        const entry = entries.find((candidate) => candidate.id === link.muscle_id);
        return entry ? [{id: entry.id, name: entry.name, group: entry.anatomical_group, role: link.role, available: true}] : [];
      })];
    }

    // Editorial links are resolved against published records only, never invented routes.
    const connections = patternConnectionsFor(recipeSlug);
    const relatedResult = connections.length
      ? await supabase.from("recipes")
        .select("slug,title,image_url,image_alt")
        .eq("published", true)
        .in("slug", connections.map((connection) => connection.slug))
        .abortSignal(AbortSignal.timeout(5000))
      : { data: [], error: null };
    if (relatedResult.error) console.error("related recipe read failed:", relatedResult.error.message);

    // The reviewed Valgus Knee source lists adductors, biceps femoris and TFL.
    const excludedTightNames = recipeSlug === "valgus-knee-knee-collapsing-inward"
      ? new Set(["fibularis longus", "fibularis brevis", "fibularis tertius"])
      : new Set<string>();
    const contentBlocks = normalizeRecipeBlocks(data.content_blocks).filter((block) =>
      block.type !== "toggle" || block.muscleRole === "weak" ||
      !excludedTightNames.has(block.title.trim().toLowerCase()),
    );
    muscles = muscles.filter((muscle) => muscle.role !== "tight" ||
      !excludedTightNames.has(muscle.name.trim().toLowerCase()));

    const muscleDictionary = (dictionaryResult.data ?? []) as unknown as RecipeMuscleEntry[];
    if (recipeSlug === "valgus-knee-knee-collapsing-inward") {
      const additions = [
        { name: "Extensor digitorum longus", role: "tight" as const, note: "A candidate to assess, rather than an assumed tight muscle. This muscle extends toes 2–5, assists ankle dorsiflexion and can assist eversion. When lifting the foot, observe whether toe extension and eversion accompany the movement. A toe-out position alone does not establish tightness or overactivity." },
        { name: "Popliteus", role: "weak" as const, note: "Assess knee rotation control and stability; inward knee movement alone does not establish weakness of this muscle." },
        { name: "Tibialis posterior", role: "weak" as const, note: "Supports the medial arch and assists foot inversion and plantarflexion. Assess its contribution when arch lowering or rearfoot eversion accompanies the knee movement; the visible pattern alone does not establish weakness." },
      ];
      const { data: addedEntries } = await supabase.from("muscles")
        .select(RECIPE_MUSCLE_COLUMNS).eq("published", true)
        .in("name", additions.map((entry) => entry.name));
      // The public atlas uses this bundled source, while CMS entries live in Supabase.
      const { default: publicAtlas } = await import("../../public/assets/data/knowledge-base.json");
      for (const addition of additions) {
        let entry: RecipeMuscleEntry | undefined = addedEntries?.find((candidate) => candidate.name.toLowerCase() === addition.name.toLowerCase()) as RecipeMuscleEntry | undefined;
        if (!entry && ["Extensor digitorum longus", "Tibialis posterior"].includes(addition.name)) {
          const atlasEntry = publicAtlas.muscles.find((candidate) => candidate.published && candidate.title.toLowerCase() === addition.name.toLowerCase());
          if (atlasEntry) {
            entry = {
              id: atlasEntry.id, name: atlasEntry.title, anatomical_group: atlasEntry.group,
              published: true, origin: atlasEntry.origin, insertion: atlasEntry.insertion,
              functions: [atlasEntry.actions], description: atlasEntry.actions,
              image_url: atlasEntry.imageUrl, image_alt: atlasEntry.imageAlt,
              image_credit: atlasEntry.imageCredit, image_source_url: atlasEntry.imageCreditUrl,
              source_name: atlasEntry.sourceName, source_url: atlasEntry.sourceUrl,
            };
          }
        }
        if (entry && !muscleDictionary.some((candidate) => candidate.id === entry.id)) {
          muscleDictionary.push(entry as unknown as RecipeMuscleEntry);
        }
        if (!muscles.some((candidate) => candidate.role === addition.role && candidate.name.toLowerCase() === addition.name.toLowerCase())) {
          muscles.push({ id: entry?.id ?? addition.name.toLowerCase().replaceAll(" ", "-"), name: addition.name, group: entry?.anatomical_group ?? "Lower leg", role: addition.role, available: Boolean(entry) });
        }
        const existing = contentBlocks.find((block) => block.type === "toggle" && block.title.trim().toLowerCase() === addition.name.toLowerCase());
        if (existing?.type === "toggle") {
          existing.note = addition.note;
          continue;
        }
        const heading = addition.role === "tight" ? "tight muscles" : "weakened muscles";
        const headingIndex = contentBlocks.findIndex((block) => block.type === "heading" && block.text.trim().toLowerCase() === heading);
        if (headingIndex >= 0) {
          contentBlocks.splice(headingIndex + 1, 0, {
            id: "valgus-knee-" + addition.name.toLowerCase().replaceAll(" ", "-"),
            type: "toggle", title: addition.name, muscleRole: addition.role,
            muscleIds: entry ? [entry.id] : [], text: "", note: addition.note,
          });
        }
      }
    }

    return {
      ...rest,
      slug,
      content_blocks: contentBlocks,
      relatedRecipes: selectPatternConnections(recipeSlug, relatedResult.data ?? []),
      muscleDictionary,
      tight: muscles.filter((m) => m.role === "tight"),
      weak: muscles.filter((m) => m.role === "weak"),
    };
}

function publishedRecipeCards() {
  return publicClient()
    .from("recipes")
    .select("slug,title,goal,summary,regions,progression_level,image_url,image_alt")
    .eq("published", true)
    .order("featured_rank", { ascending: true, nullsFirst: false });
}

/** Published recipe cards for the complete posture library. */
async function readPublishedRecipes() {
  const { data, error } = await publishedRecipeCards().limit(100);
  if (error) {
    console.error("listPublishedRecipes failed:", error.message);
    return [];
  }
  return data ?? [];
}

export const listPublishedRecipes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(() => readPublishedRecipes());

export const getRecipeLibrary = createServerFn({ method: "GET" }).handler(async () => {
  const { requireRecipeLibraryAccess } = await import("./recipe-library-access.server");
  await requireRecipeLibraryAccess();
  return readPublishedRecipes();
});

export const getRecipeLibraryPreview = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { data, error } = await publishedRecipeCards()
      .not("image_url", "is", null)
      .neq("image_url", "")
      .limit(1)
      .abortSignal(AbortSignal.timeout(5000))
      .maybeSingle();
    return error ? null : data;
  } catch {
    return null;
  }
});
