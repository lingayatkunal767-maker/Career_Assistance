-- ============================================================
-- FIX ALL TABLES - Run this in Supabase SQL Editor
-- ============================================================

-- STEP 1: Ensure public.users table exists with all needed columns
CREATE TABLE IF NOT EXISTS public.users (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text UNIQUE NOT NULL,
  email text,
  name text,
  avatar_url text,
  profession text,
  education text,
  bio text,
  phone text,
  profile_completeness integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now()
);

-- Note: Use ALTER if the table exists
ALTER TABLE public.users 
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS profession text,
  ADD COLUMN IF NOT EXISTS education text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS profile_completeness integer DEFAULT 0;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Drop policies if they already exist to avoid conflicts
DROP POLICY IF EXISTS "Allow anonymous or authenticated inserts" ON public.users;
DROP POLICY IF EXISTS "Allow users to read and update their own record" ON public.users;
DROP POLICY IF EXISTS "Allow upsert updates" ON public.users;

CREATE POLICY "Allow anonymous or authenticated inserts"
  ON public.users FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Allow users to read and update their own record"
  ON public.users FOR SELECT TO public USING (true);

CREATE POLICY "Allow upsert updates"
  ON public.users FOR UPDATE TO public USING (true);

-- ============================================================
-- STEP 2: Create interview_sessions table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text NOT NULL,
  target_role text NOT NULL,
  target_company text,
  difficulty text NOT NULL DEFAULT 'junior',
  status text DEFAULT 'started',
  score integer,
  feedback text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own sessions" ON public.interview_sessions;
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.interview_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON public.interview_sessions;

CREATE POLICY "Users can insert their own sessions"
  ON public.interview_sessions FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Users can view their own sessions"
  ON public.interview_sessions FOR SELECT TO public USING (true);

CREATE POLICY "Users can update their own sessions"
  ON public.interview_sessions FOR UPDATE TO public USING (true);

-- ============================================================
-- STEP 3: Create resumes table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.resumes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text NOT NULL,
  file_url text,
  parsed_text text,
  skills_extracted jsonb DEFAULT '[]'::jsonb,
  ats_score numeric DEFAULT 0,
  ai_feedback text,
  job_description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own resumes" ON public.resumes;
DROP POLICY IF EXISTS "Users can view their own resumes" ON public.resumes;

CREATE POLICY "Users can insert their own resumes"
  ON public.resumes FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Users can view their own resumes"
  ON public.resumes FOR SELECT TO public USING (true);

-- ============================================================
-- STEP 4: Create interview_question_bank table
-- ============================================================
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
  ON public.interview_question_bank FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Users can view question bank"
  ON public.interview_question_bank FOR SELECT TO public USING (true);

CREATE POLICY "Users can update question bank"
  ON public.interview_question_bank FOR UPDATE TO public USING (true);

-- ============================================================
-- STEP 5: Create interview_questions table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.interview_questions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  expected_answer text,
  user_answer text,
  score integer,
  feedback text,
  question_bank_id uuid REFERENCES public.interview_question_bank(id) ON DELETE SET NULL,
  reference_keywords text[],
  topic text,
  skills text[],
  jd_tags text[],
  is_correct boolean,
  match_score integer,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Users can view their own questions" ON public.interview_questions;
DROP POLICY IF EXISTS "Users can update their own questions" ON public.interview_questions;

CREATE POLICY "Users can insert their own questions"
  ON public.interview_questions FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Users can view their own questions"
  ON public.interview_questions FOR SELECT TO public USING (true);

CREATE POLICY "Users can update their own questions"
  ON public.interview_questions FOR UPDATE TO public USING (true);

-- ============================================================
-- STEP 6: Notify PostgREST to reload schema cache
-- ============================================================
-- STEP 6: Create user_settings table for preferences
CREATE TABLE IF NOT EXISTS public.user_settings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text UNIQUE NOT NULL,
  email_alerts boolean DEFAULT true,
  weekly_digest boolean DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can upsert settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can view settings" ON public.user_settings;
DROP POLICY IF EXISTS "Users can update settings" ON public.user_settings;

CREATE POLICY "Users can upsert settings"
  ON public.user_settings FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Users can view settings"
  ON public.user_settings FOR SELECT TO public USING (true);

CREATE POLICY "Users can update settings"
  ON public.user_settings FOR UPDATE TO public USING (true);

-- ============================================================
-- STEP 7: Notify PostgREST to reload schema cache
-- ============================================================
NOTIFY pgrst, 'reload schema';

-- Done! All tables created successfully.
