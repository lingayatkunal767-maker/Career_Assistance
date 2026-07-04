-- Create resumes table
CREATE TABLE IF NOT EXISTS public.resumes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text NOT NULL REFERENCES public.users(clerk_id) ON DELETE CASCADE,
  file_url text,
  parsed_text text,
  skills_extracted jsonb DEFAULT '[]'::jsonb,
  ats_score numeric DEFAULT 0,
  ai_feedback text,
  job_description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own resumes" ON public.resumes;
CREATE POLICY "Users can insert their own resumes" 
ON public.resumes FOR INSERT 
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own resumes" ON public.resumes;
CREATE POLICY "Users can view their own resumes" 
ON public.resumes FOR SELECT 
TO public
USING (true);

-- Create the 'resumes' storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for 'resumes' bucket
DROP POLICY IF EXISTS "Resume uploads" ON storage.objects;
DROP POLICY IF EXISTS "Resume public read" ON storage.objects;

CREATE POLICY "Resume uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'resumes');

CREATE POLICY "Resume public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'resumes');

-- Create interview_questions table
CREATE TABLE IF NOT EXISTS public.interview_questions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  expected_answer text,
  user_answer text,
  score integer,
  feedback text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own questions" ON public.interview_questions;
CREATE POLICY "Users can insert their own questions" 
ON public.interview_questions FOR INSERT 
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own questions" ON public.interview_questions;
CREATE POLICY "Users can view their own questions" 
ON public.interview_questions FOR SELECT 
TO public
USING (true);

DROP POLICY IF EXISTS "Users can update their own questions" ON public.interview_questions;
CREATE POLICY "Users can update their own questions" 
ON public.interview_questions FOR UPDATE 
TO public
USING (true);
