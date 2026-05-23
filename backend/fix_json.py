import re

with open('app/services/gemini_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

new_json_func = """def _sync_generate_json(prompt: str) -> dict:
    \"\"\"Blocking Gemini call â€” always run in executor thread.\"\"\"
    full_prompt = prompt + "\\nReturn ONLY valid JSON. Do not use markdown blocks, no ```json formatting."
    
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
        
    return {"error": f"Failed after retries: {str(last_error)}"}"""

content = re.sub(
    r'def _sync_generate_json\(prompt: str\) -> dict:.*?def _sync_generate_text',
    new_json_func + '\n\n\ndef _sync_generate_text',
    content,
    flags=re.DOTALL
)

with open('app/services/gemini_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
