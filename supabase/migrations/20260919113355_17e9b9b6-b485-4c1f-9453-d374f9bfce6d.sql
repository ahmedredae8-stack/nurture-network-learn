revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  is_first boolean;
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;

  select not exists (select 1 from public.user_roles where role = 'admin') into is_first;

  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if is_first then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $function$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "profiles readable by authenticated" ON public.profiles;
CREATE POLICY "profiles readable by owner or admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.public_profiles (
  id uuid PRIMARY KEY,
  display_name text,
  username text,
  avatar_url text,
  xp integer NOT NULL DEFAULT 0,
  streak integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.public_profiles TO authenticated;
GRANT ALL ON public.public_profiles TO service_role;
ALTER TABLE public.public_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public profiles readable by signed in" ON public.public_profiles
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.sync_public_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
begin
  insert into public.public_profiles (id, display_name, username, avatar_url, xp, streak, updated_at)
  values (new.id, new.display_name, new.username, new.avatar_url, new.xp, new.streak, now())
  on conflict (id) do update set
    display_name = excluded.display_name,
    username = excluded.username,
    avatar_url = excluded.avatar_url,
    xp = excluded.xp,
    streak = excluded.streak,
    updated_at = now();
  return new;
end $$;
REVOKE ALL ON FUNCTION public.sync_public_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_sync_public
AFTER INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_public_profile();

CREATE OR REPLACE FUNCTION public.delete_public_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
begin
  delete from public.public_profiles where id = old.id;
  return old;
end $$;
REVOKE ALL ON FUNCTION public.delete_public_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER profiles_sync_public_delete
AFTER DELETE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.delete_public_profile();

create table if not exists public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  msg_count int not null default 18,
  mode text not null default 'chat',
  character_ids uuid[] not null default '{}',
  brief text not null default '',
  article text not null default '',
  status text not null default 'pending',
  attempts int not null default 0,
  error text,
  priority int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_jobs_pending_idx on public.ai_jobs (status, priority, created_at);
create unique index if not exists ai_jobs_lesson_unique on public.ai_jobs (lesson_id);
grant select, insert, update, delete on public.ai_jobs to authenticated;
grant all on public.ai_jobs to service_role;
alter table public.ai_jobs enable row level security;
create policy "admins manage ai jobs" on public.ai_jobs for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table if not exists public.job_secrets (
  name text primary key,
  token text not null,
  created_at timestamptz not null default now()
);
alter table public.job_secrets enable row level security;
revoke all on public.job_secrets from anon, authenticated;
grant all on public.job_secrets to service_role;
insert into public.job_secrets (name, token)
values ('ai_jobs_tick', encode(gen_random_bytes(24), 'hex'))
on conflict (name) do nothing;
CREATE POLICY "job secrets deny client access" ON public.job_secrets FOR ALL TO authenticated USING (false) WITH CHECK (false);

GRANT SELECT ON public.courses, public.units, public.lessons, public.lesson_steps, public.characters, public.site_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courses, public.units, public.lessons, public.lesson_steps, public.characters, public.site_settings, public.ai_jobs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.user_roles, public.lesson_progress, public.notifications, public.projects, public.project_attachments, public.project_inquiries, public.project_investments, public.project_messages, public.investments, public.admin_messages, public.forum_threads, public.forum_posts, public.forum_reactions TO authenticated;
GRANT ALL ON public.courses, public.units, public.lessons, public.lesson_steps, public.characters, public.site_settings, public.ai_jobs, public.profiles, public.user_roles, public.lesson_progress, public.notifications, public.projects, public.project_attachments, public.project_inquiries, public.project_investments, public.project_messages, public.investments, public.admin_messages, public.forum_threads, public.forum_posts, public.forum_reactions, public.public_profiles, public.job_secrets TO service_role;