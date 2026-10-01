create table public.content_backups (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  scope text not null default 'course',
  unit_number integer,
  label text not null default '',
  snapshot jsonb not null,
  stats jsonb not null default '{}'::jsonb,
  created_by uuid,
  restored_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.content_backups to authenticated;
grant all on public.content_backups to service_role;

alter table public.content_backups enable row level security;

create policy "content backups admin" on public.content_backups
for all to authenticated
using (private.has_role(auth.uid(), 'admin'::app_role))
with check (private.has_role(auth.uid(), 'admin'::app_role));

create trigger content_backups_updated before update on public.content_backups
for each row execute function public.set_updated_at();

create index content_backups_course_idx on public.content_backups (course_id, created_at desc);