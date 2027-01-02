-- Index foreign-key columns used by student test-history joins and ownership filters.
-- These indexes improve joins and deletes/updates on the referenced parent rows.
CREATE INDEX IF NOT EXISTS question_attempts_test_attempt_id_idx
  ON public.question_attempts (test_attempt_id);

CREATE INDEX IF NOT EXISTS question_attempts_user_id_idx
  ON public.question_attempts (user_id);

CREATE INDEX IF NOT EXISTS test_attempts_user_id_idx
  ON public.test_attempts (user_id);
