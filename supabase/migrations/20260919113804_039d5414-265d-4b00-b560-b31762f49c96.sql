create table public.governorates (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);
create table public.districts (
  id uuid primary key default gen_random_uuid(),
  governorate_id uuid not null references public.governorates(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (governorate_id, name)
);
create table public.schools (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete cascade,
  name text not null,
  stage text,
  created_at timestamptz not null default now(),
  unique (district_id, name)
);
grant select on public.governorates, public.districts, public.schools to anon, authenticated;
grant insert, update, delete on public.governorates, public.districts, public.schools to authenticated;
grant all on public.governorates, public.districts, public.schools to service_role;
alter table public.governorates enable row level security;
alter table public.districts enable row level security;
alter table public.schools enable row level security;
create policy "governorates readable" on public.governorates for select using (true);
create policy "districts readable" on public.districts for select using (true);
create policy "schools readable" on public.schools for select using (true);
create policy "governorates admin write" on public.governorates for all to authenticated using (private.has_role(auth.uid(),'admin')) with check (private.has_role(auth.uid(),'admin'));
create policy "districts admin write" on public.districts for all to authenticated using (private.has_role(auth.uid(),'admin')) with check (private.has_role(auth.uid(),'admin'));
create policy "schools admin write" on public.schools for all to authenticated using (private.has_role(auth.uid(),'admin')) with check (private.has_role(auth.uid(),'admin'));
create policy "schools insert by signed in" on public.schools for insert to authenticated with check (true);

alter table public.profiles
  add column first_name text,
  add column father_name text,
  add column grandfather_name text,
  add column governorate_id uuid references public.governorates(id),
  add column district_id uuid references public.districts(id),
  add column school_id uuid references public.schools(id),
  add column school_name text;

alter table public.public_profiles add column school_id uuid;

create or replace function public.sync_public_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.public_profiles (id, display_name, username, avatar_url, xp, streak, school_id, updated_at)
  values (new.id, new.display_name, new.username, new.avatar_url, new.xp, new.streak, new.school_id, now())
  on conflict (id) do update set
    display_name = excluded.display_name,
    username = excluded.username,
    avatar_url = excluded.avatar_url,
    xp = excluded.xp,
    streak = excluded.streak,
    school_id = excluded.school_id,
    updated_at = now();
  return new;
end $$;
revoke all on function public.sync_public_profile() from public, anon, authenticated;

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dm','school','admin')),
  school_id uuid references public.schools(id) on delete cascade,
  title text,
  created_by uuid,
  created_at timestamptz not null default now()
);
create unique index chat_school_unique on public.chat_conversations (school_id) where kind = 'school';

create table public.chat_members (
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index chat_members_user_idx on public.chat_members (user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);

grant select, insert, update, delete on public.chat_conversations, public.chat_members, public.chat_messages to authenticated;
grant all on public.chat_conversations, public.chat_members, public.chat_messages to service_role;
alter table public.chat_conversations enable row level security;
alter table public.chat_members enable row level security;
alter table public.chat_messages enable row level security;

create or replace function private.is_chat_member(_conversation uuid, _user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chat_members m where m.conversation_id = _conversation and m.user_id = _user)
$$;
revoke all on function private.is_chat_member(uuid, uuid) from public, anon;
grant execute on function private.is_chat_member(uuid, uuid) to authenticated, service_role;

create policy "conversations readable by members" on public.chat_conversations for select to authenticated
  using (private.is_chat_member(id, auth.uid()) or private.has_role(auth.uid(),'admin'));
create policy "conversations created by signed in" on public.chat_conversations for insert to authenticated
  with check (auth.uid() = created_by);

create policy "members readable by members" on public.chat_members for select to authenticated
  using (user_id = auth.uid() or private.is_chat_member(conversation_id, auth.uid()) or private.has_role(auth.uid(),'admin'));
create policy "members insert" on public.chat_members for insert to authenticated
  with check (user_id = auth.uid() or private.is_chat_member(conversation_id, auth.uid()) or private.has_role(auth.uid(),'admin'));
create policy "members leave" on public.chat_members for delete to authenticated
  using (user_id = auth.uid() or private.has_role(auth.uid(),'admin'));

create policy "messages readable by members" on public.chat_messages for select to authenticated
  using (private.is_chat_member(conversation_id, auth.uid()) or private.has_role(auth.uid(),'admin'));
create policy "messages insert by members" on public.chat_messages for insert to authenticated
  with check (sender_id = auth.uid() and (private.is_chat_member(conversation_id, auth.uid()) or private.has_role(auth.uid(),'admin')));
create policy "messages delete own or admin" on public.chat_messages for delete to authenticated
  using (sender_id = auth.uid() or private.has_role(auth.uid(),'admin'));

alter publication supabase_realtime add table public.chat_messages;