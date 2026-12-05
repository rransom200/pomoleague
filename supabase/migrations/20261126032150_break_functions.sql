-- Users can read breaks that belong to their own sessions.
create policy "Users can read breaks from their own sessions"
  on public.session_breaks for select to authenticated
  using (exists (
    select 1 from public.sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  ));

-- Breaks are started and ended through these functions, which stamp the server's time,
-- so users can't fake how long a break lasted.
create function public.start_break()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  active_id uuid;
begin
  select id into active_id from public.sessions
  where user_id = auth.uid() and status = 'active';

  if active_id is null then
    raise exception 'No active session';
  end if;

  if exists (select 1 from public.session_breaks where session_id = active_id and ended_at is null) then
    raise exception 'Already on a break';
  end if;

  insert into public.session_breaks (session_id) values (active_id);
end;
$$;

create function public.end_break()
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.session_breaks b
  set ended_at = now()
  from public.sessions s
  where b.session_id = s.id
    and s.user_id = auth.uid()
    and s.status = 'active'
    and b.ended_at is null;
end;
$$;