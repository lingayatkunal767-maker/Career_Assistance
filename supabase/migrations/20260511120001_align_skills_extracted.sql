DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'resumes'
      AND column_name = 'skills_extracted'
      AND data_type = 'ARRAY'
  ) THEN
    ALTER TABLE public.resumes
      ALTER COLUMN skills_extracted TYPE jsonb
      USING to_jsonb(skills_extracted);
  END IF;
END $$;

ALTER TABLE public.resumes
  ALTER COLUMN skills_extracted SET DEFAULT '[]'::jsonb;

NOTIFY pgrst, 'reload schema';
