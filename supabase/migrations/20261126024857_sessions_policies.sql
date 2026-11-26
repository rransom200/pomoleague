-- Users only see their own sessions.
create policy "Users can read their own sessions"
  on public.sessions for select to authenticated
  using (user_id = (select auth.uid()));

-- Users can only start a fresh, active session for themselves. Completing a session
-- and changing RP happen through database functions later, so clients can't fake results.
create policy "Users can start their own sessions"
  on public.sessions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'active'
    and rp_change = 0
    and ended_at is null
    and started_at > now() - interval '1 minute'
  );

-- One active session per user at a time.
create unique index one_active_session_per_user
  on public.sessions (user_id) where status = 'active';