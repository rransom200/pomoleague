-- Profiles hold only public game info (username, rank, RP), and leaderboards need other users' ranks.
create policy "Logged-in users can read profiles"
  on public.profiles
  for select
  to authenticated
  using (true);