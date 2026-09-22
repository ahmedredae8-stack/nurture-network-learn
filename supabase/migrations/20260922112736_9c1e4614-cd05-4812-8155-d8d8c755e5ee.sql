-- lovable-cron-fallback-reviewed: طابور كتابة الدروس بالذكاء الاصطناعي؛ كل دورة تعالج درساً واحداً وتوقف نفسها تلقائياً عند انتهاء الطابور، وتُستأنف عند جدولة دروس جديدة
update public.courses
set character_ids = array['cbe5dc30-ca6e-48cb-8155-56759765ec62','277b7ebb-67d0-4525-965d-f77dfa04a21a']::uuid[],
    article = replace(replace(article, '«أ. سارة» مرشدة', '«أ. ابراهيم» معلّم مرشد'), '«زكي» طالب فضولي', '«نور» طالبة فضولية')
where slug = 'products';

update public.ai_jobs j
set character_ids = c.character_ids,
    article = c.article,
    msg_count = 18,
    status = 'pending',
    attempts = 0,
    error = null,
    updated_at = now()
from public.lessons l
join public.courses c on c.id = l.course_id
where j.lesson_id = l.id and c.slug = 'products';

create extension if not exists pg_cron;
create extension if not exists pg_net;

insert into public.job_secrets (name, token)
values ('ai_jobs_tick', encode(gen_random_bytes(24), 'hex'))
on conflict (name) do nothing;

-- يشغّل درساً واحداً كل دقيقة، ويلغي نفسه فور خلو الطابور
create or replace function public.ai_jobs_pump()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare tok text;
begin
  if not exists (select 1 from public.ai_jobs where status in ('pending','running') and attempts < 3) then
    perform cron.unschedule('ai-jobs-tick') where exists (select 1 from cron.job where jobname = 'ai-jobs-tick');
    return;
  end if;
  select token into tok from public.job_secrets where name = 'ai_jobs_tick';
  perform net.http_post(
    url := 'https://project--d66f3e6d-b844-4fcb-92e9-98c270207bb1-dev.lovable.app/api/public/ai-jobs-tick',
    headers := jsonb_build_object('Content-Type','application/json','x-job-token',tok),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
end $$;

revoke all on function public.ai_jobs_pump() from public, anon, authenticated;

-- تُستدعى عند جدولة دروس جديدة لإعادة تشغيل العامل
create or replace function public.ai_jobs_ensure_worker()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from cron.job where jobname = 'ai-jobs-tick') then
    perform cron.schedule('ai-jobs-tick', '* * * * *', 'select public.ai_jobs_pump();');
  end if;
end $$;

revoke all on function public.ai_jobs_ensure_worker() from public, anon;
grant execute on function public.ai_jobs_ensure_worker() to service_role;

select public.ai_jobs_ensure_worker();