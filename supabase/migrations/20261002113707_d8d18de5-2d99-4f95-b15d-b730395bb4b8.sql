create policy "auth read app files" on storage.objects for select to authenticated
 using (bucket_id in ('avatars','project-files','lesson-media','branding'));
create policy "auth upload own folder" on storage.objects for insert to authenticated
 with check (bucket_id in ('avatars','project-files') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "admin upload media" on storage.objects for insert to authenticated
 with check (bucket_id in ('lesson-media','branding') and private.has_role(auth.uid(),'admin'::public.app_role));
create policy "owner update own files" on storage.objects for update to authenticated
 using (bucket_id in ('avatars','project-files') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner delete own files" on storage.objects for delete to authenticated
 using (bucket_id in ('avatars','project-files','lesson-media','branding') and ((storage.foldername(name))[1] = auth.uid()::text or private.has_role(auth.uid(),'admin'::public.app_role)));
alter table public.profiles add column if not exists interest text;