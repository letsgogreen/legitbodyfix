import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { HomepageFeedback } from "@/components/site/HomepageFeedback";
import { BodyRegionGrid } from "@/components/site/BodyRegionGrid";
import { FeaturedPrograms } from "@/components/site/FeaturedPrograms";
import { HeroBodyMap } from "@/components/site/HeroBodyMap";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteNav } from "@/components/site/SiteNav";
import { EditableText } from "@/components/site/EditableText";
import type { HomepageCopy } from "@/data/homepage-copy";
import type { HomepageRegionData } from "@/lib/homepage.functions";
import type { PublicProgram } from "@/lib/public-programs.functions";

export type HomepageViewProps = {
  copy: HomepageCopy;
  regionData: HomepageRegionData | null;
  programs: PublicProgram[];
  regionLoadFailed: boolean;
  programLoadFailed: boolean;
};

export function HomepageView({
  copy,
  regionData,
  programs,
  regionLoadFailed,
  programLoadFailed,
}: HomepageViewProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />

      <main>
        <section className="overflow-hidden border-b border-border">
          <div className="mx-auto grid max-w-[1220px] items-center gap-8 px-4 py-9 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-16 lg:py-16">
            <div className="min-w-0">
              <p className="inline-block bg-accent px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-accent-foreground">
                <EditableText k="hero_eyebrow" value={copy.hero_eyebrow} />
              </p>
              <h1 className="original-hero-title mt-5 max-w-[620px] text-[clamp(2.75rem,13vw,5rem)] font-black uppercase leading-[0.9] tracking-[-0.06em] sm:mt-[26px]">
                <EditableText
                  k="hero_title"
                  value={copy.hero_title}
                  multiline
                  render={(value) =>
                    heroLines(value).map((line, index) => (
                      <span
                        key={`${line}-${index}`}
                        className={index >= 2 ? "original-outline block" : "block"}
                      >
                        {line}
                      </span>
                    ))
                  }
                />
              </h1>
              <p className="mt-5 max-w-[550px] text-base leading-7 text-muted-foreground sm:mt-6 sm:text-lg sm:leading-[1.65]">
                <EditableText k="hero_summary" value={copy.hero_summary} />
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#programs"
                  className="inline-flex min-h-11 items-center justify-center rounded-sm bg-accent px-6 py-3.5 text-center text-sm font-bold text-accent-foreground outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <EditableText k="hero_secondary_cta" value={copy.hero_secondary_cta} />
                </a>
                <Link
                  to="/start"
                  className="inline-flex min-h-11 items-center justify-center rounded-sm border border-foreground px-6 py-3.5 text-center text-sm font-bold outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <EditableText k="hero_primary_cta" value={copy.hero_primary_cta} />
                </Link>
              </div>
              <p className="mt-6 font-mono text-xs leading-relaxed text-muted-foreground">
                <EditableText k="hero_note" value={copy.hero_note} />
              </p>
              <Link
                to="/library"
                className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
              >
                <EditableText k="hero_library_cta" value={copy.hero_library_cta} />{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mx-auto w-full min-w-0">
              <HeroBodyMap />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="choose-path-title"
          className="border-b border-border bg-secondary/30"
        >
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-12 lg:px-8">
            <h2 id="choose-path-title" className="text-2xl font-extrabold">
              <EditableText k="paths_heading" value={copy.paths_heading} />
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {(
                [
                  { prefix: "path_direction", href: "/start" },
                  { prefix: "path_learning", href: "#regions" },
                  { prefix: "path_programs", href: "#programs" },
                ] as const
              ).map((path) => (
                <a
                  key={path.href}
                  href={path.href}
                  className="group flex min-w-0 flex-col border border-border bg-card p-5 transition-colors hover:border-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 sm:p-6"
                >
                  <span className="font-mono text-[10px] tracking-widest text-muted-foreground">
                    <EditableText
                      k={`${path.prefix}_label`}
                      value={copy[`${path.prefix}_label` as const]}
                    />
                  </span>
                  <h3 className="mt-4 text-xl font-bold">
                    <EditableText
                      k={`${path.prefix}_title`}
                      value={copy[`${path.prefix}_title` as const]}
                    />
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    <EditableText
                      k={`${path.prefix}_body`}
                      value={copy[`${path.prefix}_body` as const]}
                    />
                  </p>
                  <span className="mt-auto flex min-h-11 items-center gap-2 pt-6 text-sm font-bold">
                    <EditableText
                      k={`${path.prefix}_cta`}
                      value={copy[`${path.prefix}_cta` as const]}
                    />
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="regions" className="scroll-mt-24 border-b border-border">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)] lg:items-end">
              <div>
                <p className="font-mono text-xs font-bold tracking-[0.16em] text-muted-foreground">
                  <EditableText k="regions_eyebrow" value={copy.regions_eyebrow} />
                </p>
                <h2 className="mt-4 text-3xl font-extrabold uppercase sm:text-5xl">
                  <EditableText k="regions_heading" value={copy.regions_heading} />
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground lg:justify-self-end">
                <EditableText k="regions_intro" value={copy.regions_intro} />
              </p>
            </div>
            <div className="mt-10">
              <BodyRegionGrid initialData={regionData} loadFailed={regionLoadFailed} />
            </div>
          </div>
        </section>

        <section id="programs" className="scroll-mt-24 border-b border-border bg-secondary/40">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-5 sm:py-20 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.55fr)] lg:items-end">
              <div>
                <p className="font-mono text-xs font-bold tracking-[0.16em] text-muted-foreground">
                  <EditableText k="programs_eyebrow" value={copy.programs_eyebrow} />
                </p>
                <h2 className="mt-4 text-3xl font-extrabold uppercase sm:text-5xl">
                  <EditableText k="programs_heading" value={copy.programs_heading} />
                </h2>
              </div>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground lg:justify-self-end">
                <EditableText k="programs_intro" value={copy.programs_intro} />
              </p>
            </div>
            <div className="mt-10">
              <FeaturedPrograms programs={programs} loadFailed={programLoadFailed} />
            </div>
          </div>
        </section>

        <section
          id="method"
          aria-labelledby="method-heading"
          className="scroll-mt-24 border-b border-border bg-card"
        >
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-5 md:grid-cols-2 md:items-center md:gap-12 lg:px-8">
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.16em] text-muted-foreground">
                <EditableText k="how_eyebrow" value={copy.how_eyebrow} />
              </p>
              <h2
                id="method-heading"
                className="mt-3 max-w-lg text-3xl font-extrabold leading-tight sm:text-4xl"
              >
                <EditableText k="how_heading" value={copy.how_heading} />
              </h2>
            </div>
            <div className="max-w-lg">
              <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
                <EditableText k="how_body" value={copy.how_body} />
              </p>
              <Link
                to="/start"
                className="mt-5 inline-flex min-h-11 items-center gap-2 bg-accent px-5 py-3 text-sm font-bold text-accent-foreground hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
              >
                <EditableText k="how_cta" value={copy.how_cta} />{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <HomepageFeedback />

        <section className="bg-accent text-accent-foreground">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-5 sm:py-24 lg:px-8">
            <h2 className="text-3xl font-extrabold uppercase leading-[0.95] sm:text-6xl">
              <EditableText k="final_heading" value={copy.final_heading} />
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base text-accent-foreground/75 sm:text-lg">
              <EditableText k="final_body" value={copy.final_body} />
            </p>
            <Link
              to="/start"
              className="mt-9 inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-ink px-8 py-3.5 text-sm font-bold text-ink-foreground outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-accent"
            >
              <EditableText k="final_cta" value={copy.final_cta} />{" "}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function heroLines(title: string) {
  return title
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
