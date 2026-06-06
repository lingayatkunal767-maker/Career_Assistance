import os
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ENV_PATH = os.path.join(BASE_DIR, ".env")
load_dotenv(ENV_PATH, override=True, encoding="utf-8-sig")

def _parse_cors_origins(raw_value: str):
    if not raw_value:
        return ["http://localhost:3000", "http://127.0.0.1:3000"]

    value = raw_value.strip()
    if value == "*":
        return ["*"]

    return [origin.strip() for origin in value.split(",") if origin.strip()]


class Settings:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    GROQ_API_KEY = os.getenv("GROQ_API_KEY")
    HF_TOKEN = os.getenv("HF_TOKEN")
    SUPABASE_URL = os.getenv("SUPABASE_URL")
    SUPABASE_KEY = os.getenv("SUPABASE_KEY")
    SARVAM_API_KEY = os.getenv("SARVAM_API_KEY")
    CORS_ORIGINS = _parse_cors_origins(os.getenv("CORS_ORIGINS"))

settings = Settings()
