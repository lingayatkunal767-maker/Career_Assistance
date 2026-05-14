-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create the 'resumes' table
CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_id TEXT NOT NULL,
    file_url TEXT,
    parsed_text TEXT,
    skills_extracted JSONB DEFAULT '[]'::jsonb,
    ats_score NUMERIC DEFAULT 0,
    ai_feedback TEXT,
    job_description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS and open policies (adjust later for per-user security)
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can insert resumes" ON public.resumes;
DROP POLICY IF EXISTS "Users can view resumes" ON public.resumes;

CREATE POLICY "Users can insert resumes"
ON public.resumes FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Users can view resumes"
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

NOTIFY pgrst, 'reload schema';
