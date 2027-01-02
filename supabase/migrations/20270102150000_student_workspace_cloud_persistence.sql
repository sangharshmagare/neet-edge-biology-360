CREATE TABLE IF NOT EXISTS public.student_workspaces (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.student_workspaces ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.student_workspaces FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.student_workspaces TO authenticated;

DROP POLICY IF EXISTS "Students read their own workspace" ON public.student_workspaces;
CREATE POLICY "Students read their own workspace"
ON public.student_workspaces FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Students create their own workspace" ON public.student_workspaces;
CREATE POLICY "Students create their own workspace"
ON public.student_workspaces FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Students update their own workspace" ON public.student_workspaces;
CREATE POLICY "Students update their own workspace"
ON public.student_workspaces FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Students delete their own workspace" ON public.student_workspaces;
CREATE POLICY "Students delete their own workspace"
ON public.student_workspaces FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = user_id);

COMMENT ON TABLE public.student_workspaces IS 'Private JSON workspace snapshot for each NEET EDGE student; protected by owner-only RLS.';
