ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url text, ADD COLUMN IF NOT EXISTS profession text, ADD COLUMN IF NOT EXISTS education text, ADD COLUMN IF NOT EXISTS bio text, ADD COLUMN IF NOT EXISTS phone text, ADD COLUMN IF NOT EXISTS profile_completeness integer DEFAULT 0;

