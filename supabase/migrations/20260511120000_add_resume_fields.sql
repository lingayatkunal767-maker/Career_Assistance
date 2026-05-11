-- Add missing Resume Matcher fields
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS ats_score numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ai_feedback text,
  ADD COLUMN IF NOT EXISTS job_description text;

NOTIFY pgrst, 'reload schema';
