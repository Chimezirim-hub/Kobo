-- Kobo: savings and budget tracker
-- Run this whole file in Supabase: SQL Editor > New query > Run.

-- ---------- Tables ----------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 40),
  budget_limit numeric(14,2) check (budget_limit is null or budget_limit > 0),
  created_at   timestamptz not null default now(),
  unique (user_id, name)
);

create table public.recurring (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type         text not null check (type in ('in','out')),
  amount       numeric(14,2) not null check (amount > 0),
  category     text not null,
  note         text not null default '',
  day_of_month int  not null check (day_of_month between 1 and 28),
  last_applied date,                       -- first day of the last month it was applied
  created_at   timestamptz not null default now()
);

create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type         text not null check (type in ('in','out')),
  amount       numeric(14,2) not null check (amount > 0),
  category     text not null,
  note         text not null default '',
  occurred_on  date not null default current_date,
  recurring_id uuid references public.recurring(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table public.goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 80),
  target_amount numeric(14,2) not null check (target_amount > 0),
  saved_amount  numeric(14,2) not null default 0 check (saved_amount >= 0),
  due_on        date,
  created_at    timestamptz not null default now()
);

create index on public.transactions (user_id, occurred_on desc);
create index on public.goals (user_id);
create index on public.recurring (user_id);

-- ---------- Row-level security: every user sees only their own rows ----------
alter table public.categories   enable row level security;
alter table public.recurring    enable row level security;
alter table public.transactions enable row level security;
alter table public.goals        enable row level security;

create policy "own rows" on public.categories   for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.recurring    for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.transactions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own rows" on public.goals        for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Default categories for every new user ----------
create or replace function public.seed_categories()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.categories (user_id, name)
  select new.id, unnest(array['Food','Transport','Bills','Airtime and data','Rent','Health','Fun','Other']);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.seed_categories();

-- ---------- Add money to a goal in one atomic step ----------
create or replace function public.add_to_goal(p_goal uuid, p_amount numeric)
returns void language sql security invoker set search_path = public as $$
  update public.goals
     set saved_amount = saved_amount + p_amount
   where id = p_goal and user_id = auth.uid() and p_amount > 0;
$$;

-- ---------- Create this month's transactions from recurring items ----------
-- Safe to call every time the app opens. Rows are locked, so two devices
-- opening at once cannot create duplicates.
create or replace function public.apply_recurring()
returns int language plpgsql security invoker set search_path = public as $$
declare
  r public.recurring;
  n int := 0;
  m date := date_trunc('month', current_date)::date;
begin
  for r in
    select * from public.recurring
     where user_id = auth.uid()
       and (last_applied is null or last_applied < m)
       and extract(day from current_date) >= day_of_month
     for update
  loop
    insert into public.transactions (user_id, type, amount, category, note, occurred_on, recurring_id)
    values (r.user_id, r.type, r.amount, r.category,
            coalesce(nullif(r.note, ''), 'Recurring'), m + (r.day_of_month - 1), r.id);
    update public.recurring set last_applied = m where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
