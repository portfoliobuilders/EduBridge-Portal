-- 0076: Continuous auto-generated Employee IDs (EB-001, EB-002, ...) and offboarded staff archiving

-- 1. Add archived_at timestamp to profiles (preserved forever; cleared only if reactivated)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

COMMENT ON COLUMN public.profiles.archived_at IS
  'Timestamp when staff member was offboarded/deactivated. Null when active.';

-- Backfill archived_at for already-inactive profiles
UPDATE public.profiles
SET archived_at = COALESCE(updated_at, created_at, now())
WHERE is_active = false AND archived_at IS NULL;

-- 2. Sequence for continuous Employee IDs (never resets or reuses offboarded IDs)
CREATE SEQUENCE IF NOT EXISTS public.employee_id_seq START 1;

-- Advance sequence past any existing numeric EB-NNN employee_id
DO $$
DECLARE
  v_max_num bigint := 0;
BEGIN
  SELECT COALESCE(
    MAX(
      CASE
        WHEN employee_id ~ '^EB-[0-9]+$'
          THEN substring(employee_id FROM '^EB-([0-9]+)$')::bigint
        ELSE 0
      END
    ),
    0
  )
  INTO v_max_num
  FROM public.profiles;

  IF v_max_num > 0 THEN
    PERFORM setval('public.employee_id_seq', v_max_num, true);
  END IF;
END $$;

-- 3. Backfill existing profiles that have NULL/blank employee_id in chronological order
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT id
    FROM public.profiles
    WHERE employee_id IS NULL OR btrim(employee_id) = ''
    ORDER BY created_at ASC, id ASC
  LOOP
    UPDATE public.profiles
    SET employee_id = 'EB-' || lpad(nextval('public.employee_id_seq')::text, 3, '0')
    WHERE id = r.id;
  END LOOP;
END $$;

-- 4. Enforce case-insensitive uniqueness on non-null employee_id
CREATE UNIQUE INDEX IF NOT EXISTS profiles_employee_id_unique_idx
  ON public.profiles (lower(employee_id))
  WHERE employee_id IS NOT NULL;

-- 5. BEFORE INSERT trigger: auto-generate next EB-NNN when employee_id is omitted/blank
CREATE OR REPLACE FUNCTION public.assign_employee_id_and_archive()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.employee_id IS NULL OR btrim(NEW.employee_id) = '' THEN
      NEW.employee_id := 'EB-' || lpad(nextval('public.employee_id_seq')::text, 3, '0');
    END IF;
    IF NEW.is_active = false AND NEW.archived_at IS NULL THEN
      NEW.archived_at := now();
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Keep archived_at in sync with is_active
    IF NEW.is_active = false AND OLD.is_active = true THEN
      NEW.archived_at := now();
    ELSIF NEW.is_active = true AND OLD.is_active = false THEN
      NEW.archived_at := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_employee_id_archive ON public.profiles;
CREATE TRIGGER trg_profiles_employee_id_archive
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_employee_id_and_archive();
