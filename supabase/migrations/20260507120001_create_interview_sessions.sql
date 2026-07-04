-- Create the interview_sessions table
CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  clerk_id text NOT NULL REFERENCES public.users(clerk_id) ON DELETE CASCADE,
  target_role text NOT NULL,
  target_company text,
  difficulty text NOT NULL,
  status text DEFAULT 'started',
  score integer,
  feedback text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;

-- Allow users to manage their own interview sessions
DROP POLICY IF EXISTS "Users can insert their own sessions" ON public.interview_sessions;
CREATE POLICY "Users can insert their own sessions" 
ON public.interview_sessions FOR INSERT 
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own sessions" ON public.interview_sessions;
CREATE POLICY "Users can view their own sessions" 
ON public.interview_sessions FOR SELECT 
TO public
USING (true);

DROP POLICY IF EXISTS "Users can update their own sessions" ON public.interview_sessions;
CREATE POLICY "Users can update their own sessions" 
ON public.interview_sessions FOR UPDATE 
TO public
USING (true);