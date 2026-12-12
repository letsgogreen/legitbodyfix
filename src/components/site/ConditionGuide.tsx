import { useEffect, useState, type ReactNode } from "react";
import { FootCheckCta, footCheckConditionSlugs } from "@/components/site/FootCheckCta";
import { LibraryGate } from "@/components/site/LibraryGate";
import { useLibraryAccess } from "@/lib/useLibraryAccess";

// Only the title and summary are public; everything else opens after free sign-up.
const CONDITION_PREVIEW_SECTIONS = 0;
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { RecipeBlockContent } from "@/components/recipes/RecipeBlockContent";
import { normalizeRecipeBlocks, type RecipeContentBlock } from "@/lib/recipe-blocks";
import type { Condition } from "@/lib/conditions";

const SITE_HOSTS = new Set(["legitbodyfix.com", "www.legitbodyfix.com"]);
const INLINE = /\[([^\]]+)]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)|\*\*([^*]+)\*\*/g;

/** Returns a same-site path for internal links, the URL itself for safe external links, or null. */
function resolveHref(value: string): { href: string; internal: boolean } | null {
  const trimmed = value.trim();
  if (/^\/(?!\/)/.test(trimmed)) return { href: trimmed, internal: true };
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (SITE_HOSTS.has(url.hostname.toLowerCase()))
      return { href: `${url.pathname}${url.search}${url.hash}`, internal: true };
    return { href: url.toString(), internal: false };
  } catch {
    return null;
  }
}

function Rich({ value }: { value: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of value.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > cursor) parts.push(value.slice(cursor, index));
    if (match[3])
      parts.push(
        <strong key={index} className="font-bold text-foreground">
          {match[3]}
        </strong>,
      );
    else {
      const link = resolveHref(match[2] ?? "");
      parts.push(
        link ? (
          <a
            key={index}
            href={link.href}
            {...(link.internal ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            className="font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4"
          >
            {match[1]}
          </a>
        ) : (
          match[0]
        ),
      );
    }
    cursor = index + match[0].length;
  }
  if (cursor < value.length) parts.push(value.slice(cursor));
  return <>{parts}</>;
}

function slugify(text: string, index: number) {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return base ? `${base}` : `section-${index + 1}`;
}

/** A list item shaped like "**Label:** text" renders as a term card. */
const TERM = /^\*\*([^*]+?):?\*\*:?\s+([\s\S]+)$/;

const BODY = "text-[1.0625rem] leading-[1.8] text-foreground/90 sm:text-lg sm:leading-[1.8]";

/** Callout text: lines that start with "• " render as a list, other lines as paragraphs. */
function CalloutText({ text }: { text: string }) {
  const parts = text.split(/\n\s*\n/).map((part) => part.split("\n").filter((line) => line.trim()));
  return (
    <div className="mt-4 space-y-3 text-base leading-[1.75] text-foreground/90 sm:text-[1.0625rem]">
      {parts.map((lines, index) =>
        lines.length && lines.every((line) => /^\s*[•-]\s/.test(line)) ? (
          <ul key={index} className="space-y-2">
            {lines.map((line, i) => (
              <li key={i} className="flex gap-3">
                <span
                  className="mt-[0.7em] h-1.5 w-1.5 shrink-0 bg-foreground"
                  aria-hidden="true"
                />
                <span>
                  <Rich value={line.replace(/^\s*[•-]\s/, "")} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={index} className="whitespace-pre-wrap">
            <Rich value={lines.join("\n")} />
          </p>
        ),
      )}
    </div>
  );
}

function readingMinutes(condition: Condition, blocks: RecipeContentBlock[]) {
  const text = [
    condition.summary,
    condition.screening,
    ...blocks.map((block) =>
      "text" in block ? block.text : "items" in block ? block.items.join(" ") : "",
    ),
  ].join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));
}

type Section = { id: string; title: string; blocks: RecipeContentBlock[] };

function toSections(blocks: RecipeContentBlock[]) {
  const intro: RecipeContentBlock[] = [];
  const sections: Section[] = [];
  const used = new Set<string>();
  for (const block of blocks) {
    if (block.type === "heading" && block.level === 2) {
      let id = slugify(block.text, sections.length);
      while (used.has(id)) id = `${id}-${sections.length + 1}`;
      used.add(id);
      sections.push({ id, title: block.text, blocks: [] });
    } else (sections.at(-1)?.blocks ?? intro).push(block);
  }
  return { intro, sections };
}

/** Groups runs of consecutive buttons so they can render as a set of link cards. */
function groupButtons(blocks: RecipeContentBlock[]) {
  const out: (RecipeContentBlock | Extract<RecipeContentBlock, { type: "button" }>[])[] = [];
  for (const block of blocks) {
    const last = out.at(-1);
    if (block.type === "button") {
      if (Array.isArray(last)) last.push(block);
      else out.push([block]);
    } else out.push(block);
  }
  return out;
}

function LinkCards({ buttons }: { buttons: Extract<RecipeContentBlock, { type: "button" }>[] }) {
  const links = buttons.flatMap((button) => {
    const link = resolveHref(button.url);
    return link && button.label.trim() ? [{ ...link, label: button.label, id: button.id }] : [];
  });
  if (!links.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {links.map((link) => (
        <a
          key={link.id}
          href={link.href}
          {...(link.internal ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          className="group flex min-h-16 items-center justify-between gap-4 border border-border bg-card px-5 py-4 text-sm font-bold transition hover:border-foreground hover:bg-accent/40"
        >
          <span>{link.label}</span>
          {link.internal ? (
            <ArrowRight
              className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          ) : (
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground"
              aria-hidden="true"
            />
          )}
        </a>
      ))}
    </div>
  );
}

function Block({ block }: { block: RecipeContentBlock }) {
  if (block.type === "heading")
    return <h3 className="pt-2 text-xl font-bold leading-snug">{block.text}</h3>;
  if (block.type === "paragraph")
    return (
      <p className={`whitespace-pre-wrap ${BODY}`}>
        <Rich value={block.text} />
      </p>
    );
  if (block.type === "list") {
    const items = block.items.filter((item) => item.trim());
    const terms = items.map((item) => item.match(TERM));
    if (block.style === "bullet" && items.length >= 2 && items.length <= 4 && terms.every(Boolean))
      return (
        <dl className={`grid gap-3 ${items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
          {terms.map((match, index) => (
            <div key={index} className="flex flex-col border border-border bg-card p-5">
              <dt className="flex items-center gap-2 text-base font-bold leading-snug">
                <span
                  className="h-2.5 w-2.5 shrink-0 bg-accent ring-1 ring-foreground/70"
                  aria-hidden="true"
                />
                {match?.[1]}
              </dt>
              <dd className="mt-2 text-[15px] leading-[1.7] text-foreground/85">
                <Rich value={match?.[2] ?? ""} />
              </dd>
            </div>
          ))}
        </dl>
      );
    if (block.style === "numbered")
      return (
        <ol className="space-y-3">
          {items.map((item, index) => (
            <li key={index} className="flex gap-4 border border-border bg-card px-4 py-5 sm:px-6">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-foreground font-mono text-sm font-bold text-background">
                {index + 1}
              </span>
              <span className={`pt-0.5 ${BODY}`}>
                <Rich value={item} />
              </span>
            </li>
          ))}
        </ol>
      );
    return (
      <ul className="space-y-4">
        {items.map((item, index) => (
          <li key={index} className={`flex gap-4 ${BODY}`}>
            <span
              className="mt-[0.75em] h-2 w-2 shrink-0 bg-accent ring-1 ring-foreground/70"
              aria-hidden="true"
            />
            <span>
              <Rich value={item} />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (block.type === "callout") {
    const warn = /assess|seek|see a|red flag|warning/i.test(block.title);
    const Icon = warn ? AlertTriangle : Info;
    return (
      <aside
        className={`border px-5 py-6 sm:px-7 ${warn ? "border-foreground bg-card" : "border-border bg-secondary/70"}`}
      >
        <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
          <span
            className={`flex h-6 w-6 items-center justify-center ${warn ? "bg-foreground text-background" : "bg-accent text-foreground"}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {block.title || "Note"}
        </p>
        <CalloutText text={block.text} />
      </aside>
    );
  }
  if (block.type === "image") {
    const link = resolveHref(block.url);
    if (!link) return null;
    return (
      <figure className="overflow-hidden border border-border bg-card">
        <div className="flex justify-center bg-white">
          <img
            src={link.href}
            alt={block.alt}
            loading="lazy"
            className="h-auto max-h-[30rem] w-full object-contain"
          />
        </div>
        {block.caption || block.source ? (
          <figcaption className="space-y-1.5 border-t border-border px-5 py-4 text-sm leading-6 text-foreground/80">
            {block.caption ? (
              <p>
                <Rich value={block.caption} />
              </p>
            ) : null}
            {block.source ? (
              <p className="text-xs leading-5 text-muted-foreground">
                Image: <Rich value={block.source} />
              </p>
            ) : null}
          </figcaption>
        ) : null}
      </figure>
    );
  }
  if (block.type === "divider") return <hr className="border-border" />;
  // Toggles, videos and quotes keep their shared recipe presentation.
  return <RecipeBlockContent compact blocks={[block]} />;
}

function Blocks({ blocks }: { blocks: RecipeContentBlock[] }) {
  return (
    <div className="space-y-7">
      {groupButtons(blocks).map((item, index) =>
        Array.isArray(item) ? (
          <LinkCards key={`links-${index}`} buttons={item} />
        ) : (
          <Block key={item.id} block={item} />
        ),
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t border-border py-4 first:border-t-0 first:pt-0 last:pb-0">
      <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-2 text-[15px] leading-7">{children}</dd>
    </div>
  );
}

export function ConditionGuide({
  condition,
  region,
}: {
  condition: Condition;
  region?: string | undefined;
}) {
  const allBlocks = normalizeRecipeBlocks(condition.content_blocks);
  const { intro, sections } = toSections(allBlocks);
  const minutes = readingMinutes(condition, allBlocks);
  const access = useLibraryAccess();
  const unlocked = access === "granted";
  const visibleSections =
    access === "granted" ? sections : sections.slice(0, CONDITION_PREVIEW_SECTIONS);
  const lockedSections = access === "locked" ? sections.slice(CONDITION_PREVIEW_SECTIONS) : [];
  const lockedIds = new Set(lockedSections.map((section) => section.id));
  const [active, setActive] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const sectionKey = sections.map((section) => section.id).join("|");
  useEffect(() => {
    const ids = sectionKey.split("|").filter(Boolean);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
      let current = "";
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top < window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sectionKey]);
  const aliases = condition.tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const source = condition.sourceUrl.startsWith("https://") ? condition.sourceUrl : "";
  const facts = (
    <dl>
      {condition.joints ? <Fact label="Areas involved">{condition.joints}</Fact> : null}
      {condition.screening ? <Fact label="What to notice">{condition.screening}</Fact> : null}
      {condition.tightMuscles ? (
        <Fact label="Often overactive or restricted">
          <span className="whitespace-pre-line">{condition.tightMuscles}</span>
        </Fact>
      ) : null}
      {condition.weakMuscles ? (
        <Fact label="Often underactive">
          <span className="whitespace-pre-line">{condition.weakMuscles}</span>
        </Fact>
      ) : null}
      {source ? (
        <Fact label="Reference">
          <a
            href={source}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold underline decoration-accent decoration-2 underline-offset-4"
          >
            {condition.sourceName || "Reference"}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </Fact>
      ) : null}
    </dl>
  );

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 h-1 bg-transparent" aria-hidden="true">
        <div
          className="h-full origin-left bg-accent"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
      <header className="border-b border-border pb-10">
        <Link
          to="/conditions"
          search={{ region }}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          ← All conditions
        </Link>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
          Learn · Conditions
          {condition.bodyRegion ? (
            <>
              {" "}
              · <span className="text-foreground">{condition.bodyRegion}</span>
            </>
          ) : null}
        </p>
        <h1 className="mt-4 max-w-4xl text-[2.5rem] font-extrabold uppercase leading-[0.95] sm:text-6xl">
          {condition.title}
        </h1>
        {condition.summary ? (
          <p className="mt-6 max-w-[38rem] text-lg leading-[1.6] sm:text-[1.375rem]">
            {condition.summary}
          </p>
        ) : null}
        {aliases.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Also called
            </span>
            {aliases.map((alias) => (
              <span
                key={alias}
                className="border border-border bg-card px-3 py-1 text-xs font-semibold"
              >
                {alias}
              </span>
            ))}
          </div>
        )}
        <p className="mt-6 flex max-w-3xl items-start gap-2 text-xs leading-5 text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <span className="font-semibold text-foreground">{minutes} min read</span> · Educational
            reference, not a diagnosis or personalized treatment plan.
          </span>
        </p>
      </header>

      <div className="mt-8 grid gap-12 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20">
        <aside className="order-2">
          <div className="space-y-6 lg:sticky lg:top-24">
            <div className="border border-border bg-card p-5">
              <p className="mb-4 font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                At a glance
              </p>
              {unlocked ? (
                facts
              ) : (
                <p className="text-sm text-muted-foreground">Unlocks with free access.</p>
              )}
            </div>
            {sections.length > 1 && (
              <nav aria-label="On this page" className="hidden lg:block">
                <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  On this page
                </p>
                <ol className="space-y-1 border-l border-border">
                  {sections.map((section, index) => (
                    <li key={section.id}>
                      <a
                        href={`#${lockedIds.has(section.id) ? "library-gate" : section.id}`}
                        aria-current={active === section.id ? "location" : undefined}
                        className={`-ml-px flex gap-3 border-l-2 py-1.5 pl-4 text-sm leading-5 transition-colors hover:border-foreground hover:text-foreground ${active === section.id ? "border-foreground font-semibold text-foreground" : "border-transparent text-muted-foreground"}`}
                      >
                        <span className="font-mono text-[11px] leading-5">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>{section.title}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </div>
        </aside>

        <article className="order-1 min-w-0 max-w-[42rem]">
          {sections.length > 1 && (
            <details className="group mb-10 border border-border bg-card lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 font-mono text-[11px] font-bold uppercase tracking-[0.14em]">
                On this page · {sections.length} sections
                <span
                  className="text-base transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  ＋
                </span>
              </summary>
              <ol className="border-t border-border px-5 py-3">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${lockedIds.has(section.id) ? "library-gate" : section.id}`}
                      className="flex min-h-11 items-center gap-3 py-1 text-[15px] leading-6"
                    >
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          {unlocked && intro.length > 0 && (
            <div className="mb-16">
              <Blocks blocks={intro} />
            </div>
          )}
          <div className="space-y-16 sm:space-y-20">
            {visibleSections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <div className="border-t border-foreground/80 pt-5">
                  <span className="font-mono text-xs font-bold tracking-[0.14em] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="mt-3 text-[1.625rem] font-bold leading-[1.2] tracking-tight sm:text-[2rem]">
                    {section.title}
                  </h2>
                </div>
                <div className="mt-7">
                  <Blocks blocks={section.blocks} />
                </div>
              </section>
            ))}
          </div>
          {lockedSections.length > 0 ? (
            <LibraryGate
              id="library-gate"
              next={`/conditions/${condition.id}`}
              locked={lockedSections.map((section) => section.title)}
              className="mt-16"
            />
          ) : null}
          {condition.relatedVideoIds
            ?.split(",")
            .map((id) => id.trim())
            .filter(Boolean)
            .map((id) => (
              <a
                key={id}
                className="mt-12 inline-flex min-h-12 items-center gap-2 bg-accent px-5 font-bold"
                href={`/video.html?id=${encodeURIComponent(id)}`}
              >
                View related program <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          {footCheckConditionSlugs.has(condition.id) ? (
            <FootCheckCta from={`/conditions/${condition.id}`} className="mt-16" />
          ) : null}
        </article>
      </div>
    </>
  );
}
