import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHead, Panel, Tag } from "@/components/admin/AdminUI";
import { getBodyCheckLeads, getFootCheckLeads, getRecipeLibraryLeads } from "@/lib/admin-recipe-library-leads.functions";
import { bodyCheckPattern, isBodyCheckRegion, regionLabels } from "@/data/body-check";
import { footPatterns, isFootPattern } from "@/data/foot-check";

type FootLead = { id: string; email: string; updated_at: string; source_path: string; pattern: string; bunion: boolean; report_sent_at: string | null };
type BodyLead = { id: string; email: string; updated_at: string; source_path: string; region: string; pattern: string; bunion: boolean; goal: string; intent: string; offer: string; offer_program: string | null; report_sent_at: string | null };
type Lead = { id: string; email: string; created_at: string; updated_at: string; source_path: string };

export const Route = createFileRoute("/admin/recipe-library-leads")({
  head: () => ({ meta: [{ title: "Recipe library leads — LegitBodyFix Admin" }, { name: "robots", content: "noindex" }] }),
  component: RecipeLibraryLeadsPage,
});

function RecipeLibraryLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const topSources = Object.entries(
    leads.reduce<Record<string, number>>((all, lead) => ({ ...all, [lead.source_path]: (all[lead.source_path] ?? 0) + 1 }), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  useEffect(() => {
    void getRecipeLibraryLeads()
      .then(({ leads: rows }) => setLeads(rows))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load leads."))
      .finally(() => setLoading(false));
  }, []);
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <BodyCheckLeads />
      <PageHead title="Free library sign-ups" meta={loading ? "Loading email captures" : `${leads.length} unique email captures`} />
      {topSources.length > 0 ? (
        <Panel className="mt-6 p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Where sign-ups started</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {topSources.map(([source, count]) => (
              <Tag key={source}>{`${source} · ${count}`}</Tag>
            ))}
          </div>
        </Panel>
      ) : null}
      {error ? <Panel className="mt-6 border-destructive p-4 text-sm text-destructive">{error}</Panel> : null}
      {!error && !loading && leads.length === 0 ? <Panel className="mt-6 p-8 text-center text-sm text-muted-foreground">No free library sign-ups yet.</Panel> : null}
      <div className="mt-6 space-y-3">
        {leads.map((lead) => (
          <Panel key={lead.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <p className="min-w-0 flex-1 break-all text-sm font-bold">{lead.email}</p>
            <Tag>{lead.source_path}</Tag>
            <time className="text-xs text-muted-foreground" dateTime={lead.updated_at}>Last opened {new Date(lead.updated_at).toLocaleString()}</time>
          </Panel>
        ))}
      </div>
      <div className="mt-14">
        <FootCheckLeads />
      </div>
    </div>
  );
}

function FootCheckLeads() {
  const [leads, setLeads] = useState<FootLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    void getFootCheckLeads()
      .then(({ leads: rows }) => setLeads(rows))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load foot check leads."))
      .finally(() => setLoading(false));
  }, []);
  const counts = leads.reduce<Record<string, number>>((all, lead) => ({ ...all, [lead.pattern]: (all[lead.pattern] ?? 0) + 1 }), {});
  return (
    <section className="mb-14">
      <PageHead title="Foot check leads" meta={loading ? "Loading" : `${leads.length} verified emails · ${Object.entries(counts).map(([pattern, count]) => `${isFootPattern(pattern) ? footPatterns[pattern].title : pattern} ${count}`).join(" · ") || "no results yet"}`} />
      {error ? <Panel className="mt-6 border-destructive p-4 text-sm text-destructive">{error}</Panel> : null}
      {!error && !loading && leads.length === 0 ? <Panel className="mt-6 p-8 text-center text-sm text-muted-foreground">No foot check emails have been captured yet.</Panel> : null}
      <div className="mt-6 space-y-3">
        {leads.map((lead) => (
          <Panel key={lead.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <p className="min-w-0 flex-1 break-all text-sm font-bold">{lead.email}</p>
            <Tag>{isFootPattern(lead.pattern) ? footPatterns[lead.pattern].title : lead.pattern}</Tag>
            {lead.bunion ? <Tag>Big toe</Tag> : null}
            <Tag>{lead.source_path}</Tag>
            <span className="text-xs text-muted-foreground">{lead.report_sent_at ? "Report emailed" : "Report not emailed"}</span>
            <time className="text-xs text-muted-foreground" dateTime={lead.updated_at}>{new Date(lead.updated_at).toLocaleString()}</time>
          </Panel>
        ))}
      </div>
    </section>
  );
}

const intentLabels: Record<string, string> = {
  free: "Free, on my own",
  quick: "One short routine",
  program: "Complete guided session",
  expert: "Wants 1:1 help",
};

function countBy<T>(rows: T[], key: (row: T) => string) {
  return Object.entries(rows.reduce<Record<string, number>>((all, row) => ({ ...all, [key(row)]: (all[key(row)] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
}

function BodyCheckLeads() {
  const [leads, setLeads] = useState<BodyLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    void getBodyCheckLeads()
      .then(({ leads: rows }) => setLeads(rows))
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load body check leads."))
      .finally(() => setLoading(false));
  }, []);
  const area = (region: string) => (isBodyCheckRegion(region) ? regionLabels[region] : region);
  const patternTitle = (lead: BodyLead) => (isBodyCheckRegion(lead.region) ? bodyCheckPattern({ region: lead.region, pattern: lead.pattern }).title : lead.pattern);
  const breakdowns = [
    { label: "By area", rows: countBy(leads, (lead) => area(lead.region)) },
    { label: "Help they asked for", rows: countBy(leads, (lead) => intentLabels[lead.intent] ?? lead.intent) },
  ];
  return (
    <section className="mb-14">
      <PageHead title="Body check leads" meta={loading ? "Loading" : `${leads.length} verified results (one per email and area)`} />
      {leads.length > 0 ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {breakdowns.map((breakdown) => (
            <Panel key={breakdown.label} className="p-4 sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{breakdown.label}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {breakdown.rows.map(([label, count]) => (
                  <Tag key={label}>{`${label} · ${count}`}</Tag>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      ) : null}
      {error ? <Panel className="mt-6 border-destructive p-4 text-sm text-destructive">{error}</Panel> : null}
      {!error && !loading && leads.length === 0 ? <Panel className="mt-6 p-8 text-center text-sm text-muted-foreground">No body check emails have been captured yet.</Panel> : null}
      <div className="mt-6 space-y-3">
        {leads.map((lead) => (
          <Panel key={lead.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
            <p className="min-w-0 flex-1 break-all text-sm font-bold">{lead.email}</p>
            <Tag>{area(lead.region)}</Tag>
            <Tag>{patternTitle(lead)}</Tag>
            {lead.bunion ? <Tag>Big toe</Tag> : null}
            <Tag>{intentLabels[lead.intent] ?? lead.intent}</Tag>
            <span className="text-xs text-muted-foreground">Offered: {lead.offer}{lead.offer_program ? ` (${lead.offer_program})` : ""}</span>
            <time className="text-xs text-muted-foreground" dateTime={lead.updated_at}>{new Date(lead.updated_at).toLocaleString()}</time>
          </Panel>
        ))}
      </div>
    </section>
  );
}
