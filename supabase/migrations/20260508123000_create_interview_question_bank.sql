-- Create interview_question_bank table for seeded datasets
CREATE TABLE IF NOT EXISTS public.interview_question_bank (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id integer,
  role text NOT NULL,
  level text NOT NULL,
  topic text,
  question text NOT NULL,
  answer text NOT NULL,
  difficulty text,
  keywords text[] DEFAULT '{}',
  jd_tags text[] DEFAULT '{}',
  skills text[] DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS interview_question_bank_source_id_idx
ON public.interview_question_bank (source_id);

ALTER TABLE public.interview_question_bank ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert question bank" ON public.interview_question_bank;
DROP POLICY IF EXISTS "Users can view question bank" ON public.interview_question_bank;
DROP POLICY IF EXISTS "Users can update question bank" ON public.interview_question_bank;

CREATE POLICY "Users can insert question bank"
ON public.interview_question_bank FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Users can view question bank"
ON public.interview_question_bank FOR SELECT
TO public
USING (true);

CREATE POLICY "Users can update question bank"
ON public.interview_question_bank FOR UPDATE
TO public
USING (true);

-- Extend interview_questions with evaluation metadata
ALTER TABLE public.interview_questions
  ADD COLUMN IF NOT EXISTS question_bank_id uuid REFERENCES public.interview_question_bank(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference_keywords text[],
  ADD COLUMN IF NOT EXISTS topic text,
  ADD COLUMN IF NOT EXISTS skills text[],
  ADD COLUMN IF NOT EXISTS jd_tags text[],
  ADD COLUMN IF NOT EXISTS is_correct boolean,
  ADD COLUMN IF NOT EXISTS match_score integer;
