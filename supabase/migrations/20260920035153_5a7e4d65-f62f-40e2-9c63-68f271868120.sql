create unique index if not exists schools_district_name_uniq on public.schools (district_id, lower(name));

drop policy if exists "students can add their school" on public.schools;
create policy "students can add their school"
on public.schools for insert to authenticated
with check (char_length(trim(name)) between 3 and 120);