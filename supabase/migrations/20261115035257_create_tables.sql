-- Users' public profile and rank
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  tier int not null default 0 check (tier between 0 and 30),
  rp int not null default 0 check (rp between 0 and 99),
  last_session_at timestamptz,
  created_at timestamptz not null default now()
);

-- One row per focus session
create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  focus_minutes int not null check (focus_minutes between 25 and 180),
  break_every int not null check (break_every > 0),
  break_minutes int not null check (break_minutes >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'active'
    check (status in ('active', 'completed', 'abandoned')),
  rp_change int not null default 0,
  check (5 * break_minutes <= break_every)
);

-- One row per break taken during a session
create table session_breaks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- Friend groups
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references profiles (id) on delete cascade,
  invite_code text unique not null,
  created_at timestamptz not null default now()
);

-- Which users belong to which groups
create table group_members (
  group_id uuid not null references groups (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Speed up common lookups
create index on sessions (user_id);
create index on session_breaks (session_id);
create index on group_members (user_id);

-- Lock every table until access rules are added
alter table profiles enable row level security;
alter table sessions enable row level security;
alter table session_breaks enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;