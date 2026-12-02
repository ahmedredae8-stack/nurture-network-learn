ALTER POLICY "projects readable" ON public.projects USING (
  owner_id = (SELECT auth.uid())
  OR private.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  OR (
    stage IN ('funding'::public.project_stage, 'funded'::public.project_stage)
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.status = 'active'::public.account_status
    )
  )
);

DROP POLICY IF EXISTS "attachments readable" ON public.project_attachments;

ALTER POLICY "Authenticated users see forum views" ON public.forum_thread_views USING (
  user_id = (SELECT auth.uid())
  OR private.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);

ALTER POLICY "threads readable" ON public.forum_threads USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.status = 'active'::public.account_status
  )
);

ALTER POLICY "reactions readable" ON public.forum_reactions USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.status = 'active'::public.account_status
  )
);

ALTER POLICY "posts readable" ON public.forum_posts USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.status = 'active'::public.account_status
  )
);

ALTER POLICY "units readable" ON public.units USING (
  EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = units.course_id
      AND c.status = 'published'::public.lesson_status
  )
);

ALTER POLICY "public profiles readable by signed in" ON public.public_profiles USING (
  EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.status = 'active'::public.account_status
  )
);

ALTER POLICY "auth read app files" ON storage.objects USING (
  bucket_id = ANY (ARRAY['avatars'::text, 'project-files'::text, 'lesson-media'::text, 'branding'::text])
  AND (
    owner_id = (SELECT auth.uid()::text)
    OR private.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  )
);

CREATE OR REPLACE FUNCTION public.get_forum_thread_view_count(p_thread_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT count(*)::bigint
  FROM public.forum_thread_views v
  WHERE v.thread_id = p_thread_id
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.status = 'active'::public.account_status
    )
    AND EXISTS (
      SELECT 1
      FROM public.forum_threads t
      WHERE t.id = p_thread_id
    );
$$;

REVOKE ALL ON FUNCTION public.get_forum_thread_view_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_forum_thread_view_count(uuid) TO authenticated;