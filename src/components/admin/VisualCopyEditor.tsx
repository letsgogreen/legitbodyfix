import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Check, ExternalLink, Loader2, MousePointerClick, RotateCcw } from "lucide-react";
import { Btn, Tag } from "@/components/admin/AdminUI";
import { AboutView } from "@/components/site/AboutView";
import { HomepageView } from "@/components/site/HomepageView";
import { InlineEditProvider, type InlineEditState } from "@/components/site/EditableText";
import { aboutCopyDefaults, type AboutCopy } from "@/data/about-copy";
import { homepageCopyDefaults, type HomepageCopy } from "@/data/homepage-copy";
import { supabase } from "@/integrations/supabase/client";
import { getAboutCopy } from "@/lib/about.functions";
import { getHomepageRegionData, type HomepageRegionData } from "@/lib/homepage.functions";
import { getPublicPrograms, type PublicProgram } from "@/lib/public-programs.functions";

type PageId = "home" | "about";
type Copy = Record<string, string>;

const pages: Array<{ id: PageId; label: string; href: string }> = [
  { id: "home", label: "Homepage", href: "/" },
  { id: "about", label: "About page", href: "/about" },
];

// The admin shell uses a softer palette; the canvas restores the public one
// so the page looks exactly like the live site.
const publicPalette = {
  "--background": "oklch(1 0 0)",
  "--foreground": "oklch(0.129 0.042 264.695)",
  "--card": "oklch(1 0 0)",
  "--card-foreground": "oklch(0.129 0.042 264.695)",
  "--secondary": "oklch(0.968 0.007 247.896)",
  "--secondary-foreground": "oklch(0.208 0.042 265.755)",
  "--muted": "oklch(0.968 0.007 247.896)",
  "--muted-foreground": "oklch(0.554 0.046 257.417)",
  "--border": "oklch(0.929 0.013 255.508)",
  "--input": "oklch(0.929 0.013 255.508)",
} as CSSProperties;

type HomeData = {
  regionData: HomepageRegionData | null;
  programs: PublicProgram[];
  regionLoadFailed: boolean;
  programLoadFailed: boolean;
};

export function VisualCopyEditor() {
  const [page, setPage] = useState<PageId>("home");
  const [saved, setSaved] = useState<Record<PageId, Copy | null>>({ home: null, about: null });
  const [drafts, setDrafts] = useState<Record<PageId, Copy>>({ home: {}, about: {} });
  const [homeData, setHomeData] = useState<HomeData | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void Promise.allSettled([getHomepageRegionData(), getPublicPrograms()]).then(
      ([regionResult, programResult]) => {
        const regionData = regionResult.status === "fulfilled" ? regionResult.value : null;
        setHomeData({
          regionData,
          programs: programResult.status === "fulfilled" ? programResult.value : [],
          regionLoadFailed: regionResult.status === "rejected",
          programLoadFailed: programResult.status === "rejected",
        });
        if (!regionData)
          setError("Could not load the saved homepage text. Showing the default wording.");
        const copy: Copy = { ...(regionData?.copy ?? homepageCopyDefaults) };
        setSaved((current) => ({ ...current, home: copy }));
        setDrafts((current) => ({ ...current, home: { ...copy } }));
      },
    );
    void getAboutCopy()
      .catch(() => ({ ...aboutCopyDefaults }))
      .then((result) => {
        const copy: Copy = { ...result };
        setSaved((current) => ({ ...current, about: copy }));
        setDrafts((current) => ({ ...current, about: { ...copy } }));
      });
  }, []);

  const dirtyByPage = useMemo(() => {
    const result = {} as Record<PageId, Set<string>>;
    for (const { id } of pages) {
      const base = saved[id] ?? {};
      result[id] = new Set(Object.keys(drafts[id]).filter((key) => drafts[id][key] !== base[key]));
    }
    return result;
  }, [saved, drafts]);

  const totalDirty = dirtyByPage.home.size + dirtyByPage.about.size;

  useEffect(() => {
    if (!totalDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [totalDirty]);

  const editState: InlineEditState = {
    drafts: drafts[page],
    dirty: dirtyByPage[page],
    active,
    setActive,
    setDraft: (key, value) => {
      setPublished(false);
      setConfirming(false);
      // The live homepage falls back to the default wording when a field is empty.
      const next =
        page === "home" && !value.trim() ? ((homepageCopyDefaults as Copy)[key] ?? value) : value;
      setDrafts((current) => ({ ...current, [page]: { ...current[page], [key]: next } }));
    },
  };

  function discard() {
    setActive(null);
    setConfirming(false);
    setDrafts({ home: { ...(saved.home ?? {}) }, about: { ...(saved.about ?? {}) } });
  }

  async function publish() {
    setPublishing(true);
    setError("");
    const updated_at = new Date().toISOString();
    const rows = pages.flatMap(({ id }) =>
      [...dirtyByPage[id]].map((key) => ({ key, value: drafts[id][key] ?? "", updated_at })),
    );
    const { error: saveError } = await supabase.from("site_copy").upsert(rows);
    setPublishing(false);
    setConfirming(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setSaved({ home: { ...drafts.home }, about: { ...drafts.about } });
    setPublished(true);
  }

  const loading = page === "home" ? !saved.home || !homeData : !saved.about;
  const currentPage = pages.find((item) => item.id === page)!;

  return (
    <section id="visual-editor" className="scroll-mt-24">
      <div className="sticky top-0 z-[60] border-b border-border bg-background/95 px-5 py-3 backdrop-blur lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Page to edit"
              className="inline-flex rounded-sm border border-border bg-card p-0.5"
            >
              {pages.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={page === item.id}
                  onClick={() => {
                    setActive(null);
                    setPage(item.id);
                  }}
                  className={`min-h-9 rounded-sm px-3 text-xs font-bold ${page === item.id ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {item.label}
                  {dirtyByPage[item.id].size > 0 && (
                    <span className="ml-1.5 rounded-full bg-amber-300 px-1.5 text-[10px] text-amber-950">
                      {dirtyByPage[item.id].size}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <a
              href={currentPage.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 px-2 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              Open live page <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {published && !totalDirty && (
              <Tag tone="accent">
                <Check className="h-3 w-3" /> Live on the site
              </Tag>
            )}
            {totalDirty > 0 && !confirming && (
              <>
                <span className="text-xs font-bold">
                  {totalDirty} unsaved {totalDirty === 1 ? "change" : "changes"}
                </span>
                <Btn onClick={discard}>
                  <RotateCcw className="h-3.5 w-3.5" /> Discard
                </Btn>
                <Btn variant="ink" onClick={() => setConfirming(true)}>
                  Publish changes
                </Btn>
              </>
            )}
            {confirming && (
              <>
                <span className="text-xs font-bold">Update the live site now?</span>
                <Btn onClick={() => setConfirming(false)} disabled={publishing}>
                  Not yet
                </Btn>
                <Btn variant="accent" onClick={() => void publish()} disabled={publishing}>
                  {publishing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Yes, publish {totalDirty}
                </Btn>
              </>
            )}
          </div>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <MousePointerClick className="h-3.5 w-3.5" aria-hidden />
          Click any outlined text to edit it in place. Press Enter (or click away) to keep it, Esc
          to cancel. Edited text turns yellow until you publish.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-2 border border-destructive/40 bg-destructive/5 p-2 text-xs text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      <div
        style={publicPalette}
        className="lbf-editor-canvas relative bg-background text-foreground"
        onClickCapture={(event) => {
          // Keep the admin on this page: links in the preview don't navigate.
          if ((event.target as HTMLElement).closest("a")) event.preventDefault();
        }}
        onSubmitCapture={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {loading ? (
          <div className="grid min-h-[60vh] place-items-center text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading page" />
          </div>
        ) : (
          <InlineEditProvider value={editState}>
            {page === "home" && homeData ? (
              <HomepageView
                copy={{ ...homepageCopyDefaults, ...drafts.home } as HomepageCopy}
                regionData={homeData.regionData}
                programs={homeData.programs}
                regionLoadFailed={homeData.regionLoadFailed}
                programLoadFailed={homeData.programLoadFailed}
              />
            ) : (
              <AboutView copy={{ ...aboutCopyDefaults, ...drafts.about } as AboutCopy} />
            )}
          </InlineEditProvider>
        )}
      </div>
    </section>
  );
}
