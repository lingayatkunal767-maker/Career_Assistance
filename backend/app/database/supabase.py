from supabase import create_client, Client
from app.config import settings

supabase: Client = None

def _init_supabase():
    global supabase
    url = settings.SUPABASE_URL
    key = settings.SUPABASE_KEY

    if not url or not url.startswith("http"):
        print("Warning: SUPABASE_URL is not set or invalid. Supabase features will be disabled.")
        return

    if not key or key == "your_supabase_anon_key_here":
        print("Warning: SUPABASE_KEY is not set. Supabase features will be disabled.")
        return

    try:
        supabase = create_client(url, key)
        print(f"✓ Supabase client initialized for: {url}")
    except Exception as e:
        print(f"Warning: Could not initialize Supabase client: {e}")
        supabase = None

_init_supabase()
