-- Leads captured by the free foot self-check (/foot-check).
create table if not exists public.foot_check_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  pattern text not null check (pattern in ('high-arch-varus', 'flat-pronated', 'unstable-ankle', 'balanced')),
  bunion boolean not null default false,
  answers jsonb not null default '{}'::jsonb,
  source_path text not null default '/foot-check' check (char_length(source_path) between 1 and 500),
  report_sent_at timestamptz,
  constraint foot_check_leads_email_key unique (email)
);

create index if not exists foot_check_leads_updated_at_idx
  on public.foot_check_leads (updated_at desc);

alter table public.foot_check_leads enable row level security;

drop policy if exists "Administrators can read foot check leads" on public.foot_check_leads;

create policy "Administrators can read foot check leads"
  on public.foot_check_leads for select
  to authenticated
  using (public.is_admin());

grant select on public.foot_check_leads to authenticated;
grant all on public.foot_check_leads to service_role;
