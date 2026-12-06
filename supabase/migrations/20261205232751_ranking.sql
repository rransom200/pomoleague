-- Master has no subranks, so its RP keeps growing to rank Master players against each other.
alter table public.profiles drop constraint profiles_rp_check;
alter table public.profiles add constraint profiles_rp_check check (rp >= 0 and (rp <= 99 or tier = 30));

-- Tiers 0-29 are Bronze V through Diamond I (five per major rank); 30 is Master.
create function public.earn_multiplier(tier int)
returns numeric
language sql immutable
as $$ select (array[1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4])[tier / 5 + 1] $$;

create function public.penalty_multiplier(tier int)
returns numeric
language sql immutable
as $$ select (array[0.5, 0.65, 0.8, 0.95, 1.1, 1.25, 1.5])[tier / 5 + 1] $$;

create function public.apply_rp(tier int, rp int, change int, out new_tier int, out new_rp int)
language plpgsql immutable
as $$
begin
  new_tier := tier;
  new_rp := rp + change;

  if change >= 0 then
    -- Promote once per 100 RP, carrying the extra over.
    while new_rp >= 100 and new_tier < 30 loop
      new_rp := new_rp - 100;
      new_tier := new_tier + 1;
    end loop;
  elsif rp = 0 and tier % 5 = 0 then
    -- A loss at 0 RP in a major rank's lowest subrank drops to the rank below at 75 RP.
    -- Bronze V is the floor.
    new_tier := greatest(tier - 1, 0);
    new_rp := case when tier = 0 then 0 else 75 end;
  else
    -- Losses carry across subranks, but stop at 0 at a major rank boundary.
    while new_rp < 0 loop
      if new_tier % 5 = 0 then
        new_rp := 0;
      else
        new_tier := new_tier - 1;
        new_rp := new_rp + 100;
      end if;
    end loop;
  end if;
end;
$$;

-- Focus time left, using the server's clock. A running break pauses focus time.
create function public.focus_seconds_left(s public.sessions)
returns numeric
language sql stable
set search_path = ''
as $$
  select s.focus_minutes * 60
    - extract(epoch from now() - s.started_at)
    + coalesce(sum(extract(epoch from coalesce(b.ended_at, now()) - b.started_at)), 0)
  from public.session_breaks b
  where b.session_id = s.id
$$;

-- The RP a user would lose by quitting their active session right now.
create function public.quit_penalty()
returns int
language sql stable
security definer set search_path = ''
as $$
  select round(ceil(greatest(public.focus_seconds_left(s), 0) / 60) * public.penalty_multiplier(p.tier))::int
  from public.sessions s
  join public.profiles p on p.id = s.user_id
  where s.user_id = auth.uid() and s.status = 'active'
$$;

-- Completes (quit = false) or quits (quit = true) the active session and updates the user's rank.
create function public.end_session(quit boolean)
returns json
language plpgsql
security definer set search_path = ''
as $$
declare
  s public.sessions;
  p public.profiles;
  change int;
  ranked record;
begin
  select * into s from public.sessions where user_id = auth.uid() and status = 'active' for update;
  if not found then
    raise exception 'No active session';
  end if;
  select * into p from public.profiles where id = s.user_id for update;

  if quit then
    change := -public.quit_penalty();
  elsif public.focus_seconds_left(s) > 5 then
    raise exception 'Session is not finished yet';
  else
    change := round(s.focus_minutes * public.earn_multiplier(p.tier));
  end if;

  select * into ranked from public.apply_rp(p.tier, p.rp, change);

  update public.session_breaks set ended_at = now() where session_id = s.id and ended_at is null;
  update public.sessions
  set status = case when quit then 'abandoned' else 'completed' end, ended_at = now(), rp_change = change
  where id = s.id;
  update public.profiles
  set tier = ranked.new_tier,
      rp = ranked.new_rp,
      last_session_at = case when quit then last_session_at else now() end
  where id = p.id;

  return json_build_object('rp_change', change, 'tier_before', p.tier);
end;
$$;