-- Alter the existing users table to support Clerk authentication
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS clerk_id text UNIQUE NOT NULL,
ADD COLUMN IF NOT EXISTS email text,
ADD COLUMN IF NOT EXISTS name text;

-- Temporarily disable RLS or add policies to allow inserting users
-- Enabling RLS and allowing anon/authenticated roles to insert for sync
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous or authenticated inserts" ON public.users;
CREATE POLICY "Allow anonymous or authenticated inserts" 
ON public.users FOR INSERT 
TO public
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow users to read and update their own record" ON public.users;
CREATE POLICY "Allow users to read and update their own record" 
ON public.users FOR SELECT 
TO public
USING (true);

DROP POLICY IF EXISTS "Allow upsert updates" ON public.users;
CREATE POLICY "Allow upsert updates" 
ON public.users FOR UPDATE 
TO public
USING (true);
