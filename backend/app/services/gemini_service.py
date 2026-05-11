import json
from app.config import settings

try:
    from google import genai
    from google.genai import types
    _gemini_import_error = None
except Exception as e:
    genai = None
    types = None
    _gemini_import_error = str(e)

MODEL_NAME = getattr(settings, "GEMINI_MODEL", None) or "gemini-1.5-flash-latest"

def _get_client():
    if genai is None:
        return None, f"google-genai SDK not installed: {_gemini_import_error}"

    api_key = getattr(settings, "GEMINI_API_KEY", None)
    if not api_key:
        return None, "GEMINI_API_KEY is not set"

    try:
        return genai.Client(api_key=api_key), None
    except Exception as e:
        return None, str(e)

async def generate_json_response(prompt: str) -> dict:
    """Calls Gemini API and ensures a valid JSON response."""
    client, error = _get_client()
    if error:
        return {"error": error}

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt + "\nReturn ONLY valid JSON. Do not use markdown blocks.",
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )
        try:
            return json.loads(response.text)
        except json.JSONDecodeError:
            print("Failed to parse JSON:", response.text)
            return {"error": "Invalid JSON response from LLM"}
    except Exception as e:
        return {"error": str(e)}

async def generate_text_response(prompt: str) -> str:
    client, error = _get_client()
    if error:
        return error

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
        )
        return response.text or ""
    except Exception as e:
        return str(e)
