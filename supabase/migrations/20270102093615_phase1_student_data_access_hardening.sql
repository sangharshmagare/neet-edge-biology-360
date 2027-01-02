-- Phase 1 security hardening: student-owned data is never accessible to anon.
REVOKE ALL ON TABLE public.profiles, public.study_progress, public.test_attempts, public.question_attempts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles, public.study_progress, public.test_attempts, public.question_attempts TO authenticated;

DROP POLICY IF EXISTS "Users manage own profile" ON public.profiles;
CREATE POLICY "Users manage own profile"
ON public.profiles FOR ALL TO authenticated
USING ((SELECT auth.uid()) = id)
WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Users manage own progress" ON public.study_progress;
CREATE POLICY "Users manage own progress"
ON public.study_progress FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users manage own tests" ON public.test_attempts;
CREATE POLICY "Users manage own tests"
ON public.test_attempts FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users manage own answers" ON public.question_attempts;
CREATE POLICY "Users manage own answers"
ON public.question_attempts FOR ALL TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

-- Public registration endpoint is intentionally insert-only.
REVOKE ALL ON TABLE public.student_registrations FROM anon, authenticated;
GRANT INSERT ON TABLE public.student_registrations TO anon;
DROP POLICY IF EXISTS "Public can register students" ON public.student_registrations;
CREATE POLICY "Public can register students"
ON public.student_registrations FOR INSERT TO anon
WITH CHECK (
  char_length(trim(full_name)) BETWEEN 2 AND 100
  AND email = trim(email)
  AND email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'
);

-- This event-trigger helper is not an application RPC endpoint.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
