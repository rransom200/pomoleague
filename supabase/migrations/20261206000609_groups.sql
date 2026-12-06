-- Checks membership without triggering the group_members rules again, which would loop forever.
create function public.is_group_member(gid uuid)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;

create policy "Members can read their groups"
  on public.groups for select to authenticated
  using (public.is_group_member(id));

create policy "Members can read their group's members"
  on public.group_members for select to authenticated
  using (public.is_group_member(group_id));

-- Creates a group with a random invite code and adds the creator as its first member.
create function public.create_group(group_name text)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;
  if char_length(trim(group_name)) not between 1 and 40 then
    raise exception 'Group name must be 1 to 40 characters';
  end if;

  insert into public.groups (name, owner_id, invite_code)
  values (trim(group_name), auth.uid(), upper(substr(md5(random()::text), 1, 8)))
  returning id into new_id;

  insert into public.group_members (group_id, user_id) values (new_id, auth.uid());
  return new_id;
end;
$$;

-- Joins the group with this invite code. Joining a group you're already in does nothing.
create function public.join_group(code text)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  gid uuid;
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;

  select id into gid from public.groups where invite_code = upper(trim(code));
  if gid is null then
    raise exception 'No group with that invite code';
  end if;

  insert into public.group_members (group_id, user_id) values (gid, auth.uid()) on conflict do nothing;
  return gid;
end;
$$;