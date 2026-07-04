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
ON public.user_settings FOR INSERT
TO public
WITH CHECK (true);

CREATE POLICY "Users can view settings"
ON public.user_settings FOR SELECT
TO public
USING (true);

CREATE POLICY "Users can update settings"
ON public.user_settings FOR UPDATE
TO public
USING (true);

NOTIFY pgrst, 'reload schema';
