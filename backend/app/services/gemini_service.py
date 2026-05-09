import json
from app.config import settings

try:
    import google.generativeai as genai
    _gemini_import_error = None
except Exception as e:
    genai = None
    _gemini_import_error = str(e)

MODEL_NAME = "gemini-1.5-flash"

def _get_model():
    if genai is None:
        return None, f"Gemini SDK not installed: {_gemini_import_error}"

    api_key = getattr(settings, "GEMINI_API_KEY", None)
    if not api_key:
        return None, "GEMINI_API_KEY is not set"

    try:
        genai.configure(api_key=api_key)
        return genai.GenerativeModel(MODEL_NAME), None
    except Exception as e:
        return None, str(e)

async def generate_json_response(prompt: str) -> dict:
    """Calls Gemini API and ensures a valid JSON response."""
    model, error = _get_model()
    if error:
        return {"error": error}

    try:
        response = model.generate_content(
            prompt + "\nReturn ONLY valid JSON. Do not use markdown blocks.",
            generation_config=genai.GenerationConfig(response_mime_type="application/json")
        )
        try:
            return json.loads(response.text)
        except json.JSONDecodeError:
            print("Failed to parse JSON:", response.text)
            return {"error": "Invalid JSON response from LLM"}
    except Exception as e:
        return {"error": str(e)}

async def generate_text_response(prompt: str) -> str:
    model, error = _get_model()
    if error:
        return error

    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return str(e)
