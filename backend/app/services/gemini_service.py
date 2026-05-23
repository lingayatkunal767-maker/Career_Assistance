import json
import asyncio
import time
from concurrent.futures import ThreadPoolExecutor
from app.config import settings

# Try new SDK first (google-genai), fall back to deprecated google.generativeai
_sdk = None
_sdk_type = None
_sdk_error = None

try:
    from google import genai as _new_genai
    _sdk = _new_genai
    _sdk_type = "new"
except Exception as e1:
    try:
        import google.generativeai as _old_genai
        _sdk = _old_genai
        _sdk_type = "old"
    except Exception as e2:
        _sdk_error = f"new SDK: {e1} | old SDK: {e2}"

# gemini-2.5-flash is fast
MODEL_NAME = getattr(settings, "GEMINI_MODEL", None) or "gemini-2.5-flash"

_executor = ThreadPoolExecutor(max_workers=4)
GEMINI_TIMEOUT = 30  # seconds

_client = None  # for new SDK


def _get_client():
    global _client
    if _client is not None:
        return _client
    api_key = getattr(settings, "GEMINI_API_KEY", None)
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set")
    if _sdk_type == "new":
        _client = _sdk.Client(api_key=api_key)
    else:
        _sdk.configure(api_key=api_key)
        _client = True  # sentinel
    return _client


def _setup_check():
    if _sdk is None:
        return f"Gemini SDK not installed: {_sdk_error}"
    api_key = getattr(settings, "GEMINI_API_KEY", None)
    if not api_key:
        return "GEMINI_API_KEY is not set"
    return None


def _sync_generate_json(prompt: str) -> dict:
    """Blocking Gemini call â€” always run in executor thread."""
    full_prompt = prompt + "\nReturn ONLY valid JSON. Do not use markdown blocks, no ```json formatting."
    
    models_to_try = [MODEL_NAME, "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"]
    last_error = None
    
    for attempt in range(3):
        for model_name in models_to_try:
            try:
                client = _get_client()
                if _sdk_type == "new":
                    response = client.models.generate_content(
                        model=model_name,
                        contents=full_prompt,
                        config={"response_mime_type": "application/json"},
                    )
                    text = response.text
                else:
                    model = _sdk.GenerativeModel(model_name)
                    response = model.generate_content(
                        full_prompt,
                        generation_config={"response_mime_type": "application/json"},
                    )
                    text = response.text

                # Clean up any potential markdown wraps
                text = text.strip()
                if text.startswith("```json"):
                    text = text[7:]
                if text.startswith("```"):
                    text = text[3:]
                if text.endswith("```"):
                    text = text[:-3]
                text = text.strip()

                return json.loads(text)
            except json.JSONDecodeError as e:
                print(f"[Gemini] Failed to parse JSON response with model {model_name}: {e}")
                last_error = e
            except Exception as e:
                print(f"[Gemini] generate_json error with {model_name} (attempt {attempt+1}): {e}")
                last_error = e
        
        import time
        time.sleep(2)
        
    return {"error": f"Failed after retries: {str(last_error)}"}


def _sync_generate_text(prompt: str) -> str:
    """Blocking Gemini call â€” always run in executor thread."""
    models_to_try = [MODEL_NAME, "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"]
    last_error = None
    
    for attempt in range(3):
        for model_name in models_to_try:
            try:
                client = _get_client()
                if _sdk_type == "new":
                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                    )
                    return response.text or ""
                else:
                    model = _sdk.GenerativeModel(model_name)
                    response = model.generate_content(prompt)
                    return response.text or ""
            except Exception as e:
                print(f"[Gemini] generate_text error with {model_name} (attempt {attempt+1}): {e}")
                last_error = e
        
        import time
        time.sleep(2)
        
    return str(last_error)


async def generate_json_response(prompt: str) -> dict:
    """Non-blocking: runs Gemini in thread pool, with timeout."""
    err = _setup_check()
    if err:
        return {"error": err}

    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(_executor, _sync_generate_json, prompt),
            timeout=GEMINI_TIMEOUT,
        )
        return result
    except asyncio.TimeoutError:
        print(f"[Gemini] Timed out after {GEMINI_TIMEOUT}s")
        return {"error": f"Gemini timed out after {GEMINI_TIMEOUT}s"}
    except Exception as e:
        print(f"[Gemini] Async error: {e}")
        return {"error": str(e)}


async def generate_text_response(prompt: str) -> str:
    err = _setup_check()
    if err:
        return err

    loop = asyncio.get_event_loop()
    try:
        result = await asyncio.wait_for(
            loop.run_in_executor(_executor, _sync_generate_text, prompt),
            timeout=GEMINI_TIMEOUT,
        )
        return result
    except asyncio.TimeoutError:
        return f"Gemini timed out after {GEMINI_TIMEOUT}s"
    except Exception as e:
        return str(e)
