import google.generativeai as genai
from app.config import settings
import json

# Configure Gemini
if settings.GEMINI_API_KEY:
    genai.configure(api_key=settings.GEMINI_API_KEY)

# Use gemini-1.5-flash as the default model
model = genai.GenerativeModel("gemini-1.5-flash")

async def generate_json_response(prompt: str) -> dict:
    \"\"\"Calls Gemini API and ensures a valid JSON response.\"\"\"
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
    try:
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        return str(e)
