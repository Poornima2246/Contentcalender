-- CodeWithPoorni Content OS — Supabase schema
-- Run this whole file once in: Supabase dashboard → SQL Editor → New query → Run.
-- Every table is private to the signed-in user (row-level security).

create extension if not exists "pgcrypto";

-- keep updated_at fresh on every update
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- settings
create table public.settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand_name text not null default 'CodeWithPoorni',
  founder text,
  tagline text,
  business text,
  primary_handle text,
  business_handle text,
  weekly_target int not null default 2 check (weekly_target > 0),
  objectives jsonb not null default '["Reach","Trust","Engagement","Leads"]',
  workflow jsonb not null default '[]',
  next_code int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- ---------------------------------------------------------------- pillars & topics
create table public.pillars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  purpose text,
  color text not null default 'lavender',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pillar_id uuid not null references public.pillars(id) on delete cascade,
  name text not null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- client projects
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text,
  type text,
  description text,
  requirements text,
  features text,
  problems text,
  progress int not null default 0 check (progress between 0 and 100),
  status text not null default 'Planning',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- content (ideas → published)
create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text not null,                                   -- CP-001, CP-002 …
  title text not null,
  pillar_id uuid references public.pillars(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  angle text,                                           -- which Project Content Engine suggestion created it
  format text not null default 'Reel',
  objective text,
  audience text,
  hook text,
  description text,
  source text,
  priority text not null default 'medium' check (priority in ('high','medium','low')),
  stage text not null default 'idea' check (stage in
    ('idea','selected','script','ready_to_shoot','shooting','editing','ready_to_publish','scheduled','published')),
  planned_date date,
  published_at date,
  notes text,
  -- workspace
  script jsonb not null default '{}',                   -- intro, story, takeaway, cta, full
  production jsonb not null default '{}',               -- shooting, broll[], voiceover, screen, editing, cover
  caption text,
  hashtags text,
  seo_keywords text,
  cover_title text,
  published_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, code)
);
create index content_items_stage_idx on public.content_items (user_id, stage);
create index content_items_planned_idx on public.content_items (user_id, planned_date);

-- ---------------------------------------------------------------- analytics (manual now, API-ready)
create table public.post_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content_id uuid not null unique references public.content_items(id) on delete cascade,
  views bigint not null default 0,
  reach bigint not null default 0,
  likes bigint not null default 0,
  comments bigint not null default 0,
  shares bigint not null default 0,
  saves bigint not null default 0,
  profile_visits bigint not null default 0,
  followers_gained bigint not null default 0,
  enquiries bigint not null default 0,
  source text not null default 'manual',                -- 'manual' | 'instagram_api'
  external_id text,                                     -- Instagram media id, for a future API sync
  fetched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- daily b-roll
create table public.broll_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null,
  position int not null default 0,
  active boolean not null default true,                 -- "removed" items are archived so history stays intact
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.broll_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id uuid not null references public.broll_items(id) on delete cascade,
  log_date date not null,
  done boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id, log_date)
);

-- ---------------------------------------------------------------- triggers + row level security
do $$
declare t text;
begin
  foreach t in array array['settings','pillars','topics','projects','content_items','post_metrics','broll_items','broll_logs']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_updated_at', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s owner access" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t, t);
  end loop;
end $$;
