-- Assign a stable six-digit student ID to every authenticated profile.
-- IDs are generated server-side and protected by a partial unique index.
CREATE OR REPLACE FUNCTION public.assign_student_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  candidate text;
BEGIN
  IF NEW.student_id IS NULL OR NEW.student_id !~ '^[0-9]{6}$' THEN
    LOOP
      candidate := lpad((floor(random() * 1000000)::integer)::text, 6, '0');
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.student_id = candidate
          AND p.id IS DISTINCT FROM NEW.id
      );
    END LOOP;
    NEW.student_id := candidate;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_assign_student_id ON public.profiles;
CREATE TRIGGER profiles_assign_student_id
BEFORE INSERT OR UPDATE OF student_id ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.assign_student_id();

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_student_id_format_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_student_id_format_check
  CHECK (student_id IS NULL OR student_id ~ '^[0-9]{6}$');

CREATE UNIQUE INDEX IF NOT EXISTS profiles_student_id_unique
  ON public.profiles (student_id)
  WHERE student_id IS NOT NULL;

REVOKE ALL ON FUNCTION public.assign_student_id() FROM PUBLIC, anon, authenticated;
