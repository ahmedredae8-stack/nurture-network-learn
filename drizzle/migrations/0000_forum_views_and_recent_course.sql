ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL;

CREATE TABLE public.forum_thread_views (
  thread_id uuid NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (thread_id, user_id)
);
GRANT SELECT, INSERT ON public.forum_thread_views TO authenticated;
GRANT ALL ON public.forum_thread_views TO service_role;
ALTER TABLE public.forum_thread_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users see forum views" ON public.forum_thread_views FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users record their own forum views" ON public.forum_thread_views FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX forum_thread_views_thread_idx ON public.forum_thread_views(thread_id);