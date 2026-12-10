-- Leads captured by the free body check survey (/body-check).
-- One row per email and body area; retaking the check for the same area updates it.
create table if not exists public.body_check_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  region text not null check (region in ('neck-shoulder', 'back-hip', 'knee', 'ankle-foot')),
  pattern text not null check (char_length(pattern) between 1 and 40),
  bunion boolean not null default false,
  goal text not null default '' check (char_length(goal) <= 40),
  tried text not null default '' check (char_length(tried) <= 40),
  intent text not null check (intent in ('free', 'quick', 'program', 'expert')),
  offer text not null check (offer in ('free', 'entry', 'core', 'expert', 'waitlist')),
  offer_program text check (offer_program is null or char_length(offer_program) <= 100),
  answers jsonb not null default '{}'::jsonb,
  source_path text not null default '/body-check' check (char_length(source_path) between 1 and 500),
  report_sent_at timestamptz,
  constraint body_check_leads_email_region_key unique (email, region)
);

create index if not exists body_check_leads_updated_at_idx
  on public.body_check_leads (updated_at desc);

alter table public.body_check_leads enable row level security;

drop policy if exists "Administrators can read body check leads" on public.body_check_leads;

create policy "Administrators can read body check leads"
  on public.body_check_leads for select
  to authenticated
  using (public.is_admin());

grant select on public.body_check_leads to authenticated;
grant all on public.body_check_leads to service_role;
