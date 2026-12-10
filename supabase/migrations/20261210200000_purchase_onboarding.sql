-- Unboxing funnel: one first-week email sequence per paid order.
-- Day 0 is sent at purchase; days 2 and 7 are scheduled in Resend.
create table if not exists public.purchase_onboarding (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  order_id uuid not null references public.orders(id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 320),
  program_slug text not null check (char_length(program_slug) between 1 and 100),
  d0_email_id text,
  d2_email_id text,
  d7_email_id text,
  emails_queued_at timestamptz,
  constraint purchase_onboarding_order_id_key unique (order_id)
);

alter table public.purchase_onboarding enable row level security;

drop policy if exists "Administrators can read purchase onboarding" on public.purchase_onboarding;

create policy "Administrators can read purchase onboarding"
  on public.purchase_onboarding for select
  to authenticated
  using (public.is_admin());

grant select on public.purchase_onboarding to authenticated;
grant all on public.purchase_onboarding to service_role;
