DROP POLICY IF EXISTS "amsg insert" ON public.admin_messages;
CREATE POLICY "amsg insert" ON public.admin_messages FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND (from_admin = false OR private.has_role(auth.uid(), 'admin'::app_role))
  AND (project_id IS NULL OR private.has_role(auth.uid(), 'admin'::app_role)
       OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid()))
);