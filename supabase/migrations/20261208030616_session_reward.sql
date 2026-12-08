-- The RP a user would earn by completing their active session.
create function public.session_reward()
returns int
language sql stable
security definer set search_path = ''
as $$
  select round(s.focus_minutes * public.earn_multiplier(p.tier))::int
  from public.sessions s
  join public.profiles p on p.id = s.user_id
  where s.user_id = auth.uid() and s.status = 'active'
$$;