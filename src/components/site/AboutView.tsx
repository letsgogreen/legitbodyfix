import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteNav } from "@/components/site/SiteNav";
import { EditableText, useIsInlineEditing } from "@/components/site/EditableText";
import type { AboutCopy } from "@/data/about-copy";

function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function AboutView({ copy }: { copy: AboutCopy }) {
  const editing = useIsInlineEditing();
  const showCredentials = editing || Boolean(copy.about_credentials_body.trim());
  return <div className="min-h-screen bg-background text-foreground">
    <SiteNav />
    <main>
      <section className="border-b border-border">
        <div className="mx-auto max-w-5xl px-5 py-16 lg:px-8 lg:py-24">
          <p className="font-mono text-xs font-bold uppercase tracking-[.18em] text-muted-foreground"><EditableText k="about_eyebrow" value={copy.about_eyebrow} /></p>
          <h1 className="mt-5 max-w-3xl break-words text-4xl font-extrabold leading-[1.06] tracking-[-.03em] sm:text-6xl"><EditableText k="about_title" value={copy.about_title} /></h1>
          <p className="mt-7 max-w-3xl text-lg leading-8 text-muted-foreground"><EditableText k="about_intro" value={copy.about_intro} /></p>
        </div>
      </section>
      <section aria-labelledby="movement-maintenance" className="border-b border-border">
        <article className="mx-auto max-w-5xl px-5 py-14 lg:px-8 lg:py-20">
          <div className="max-w-[65ch]">
            <h2 id="movement-maintenance" className="text-3xl font-extrabold leading-tight sm:text-4xl">
              <EditableText k="about_story_heading" value={copy.about_story_heading} />
            </h2>
            <EditableText
              k="about_story_body"
              value={copy.about_story_body}
              multiline
              as="div"
              className="mt-6 block space-y-5 text-lg leading-8 text-muted-foreground"
              render={(value) => paragraphs(value).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            />
          </div>
        </article>
      </section>
      <section className="border-b border-border bg-secondary/35">
        <div className="mx-auto grid max-w-5xl gap-px bg-border px-5 py-14 md:grid-cols-2 lg:px-8 lg:py-20">
          <article className="bg-background p-7 sm:p-9"><h2 className="text-2xl font-extrabold"><EditableText k="about_method_title" value={copy.about_method_title} /></h2><p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground"><EditableText k="about_method_body" value={copy.about_method_body} multiline /></p></article>
          <article className="bg-background p-7 sm:p-9"><h2 className="text-2xl font-extrabold"><EditableText k="about_scope_title" value={copy.about_scope_title} /></h2><p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground"><EditableText k="about_scope_body" value={copy.about_scope_body} multiline /></p></article>
        </div>
      </section>
      <section className={`mx-auto grid max-w-5xl gap-10 px-5 py-14 lg:px-8 lg:py-20 ${showCredentials ? "md:grid-cols-2" : ""}`}><article><h2 className="text-3xl font-black uppercase"><EditableText k="about_operator_title" value={copy.about_operator_title} /></h2><p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground"><EditableText k="about_operator_body" value={copy.about_operator_body} multiline /></p></article>{showCredentials && <article><h2 className="text-3xl font-black uppercase"><EditableText k="about_credentials_title" value={copy.about_credentials_title} /></h2><p className="mt-4 whitespace-pre-line leading-7 text-muted-foreground"><EditableText k="about_credentials_body" value={copy.about_credentials_body} multiline /></p>{editing && !copy.about_credentials_body.trim() && <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Hidden on the live page until credentials are added</p>}</article>}</section>
    </main>
    <SiteFooter showOperatorContact={false} />
  </div>;
}
