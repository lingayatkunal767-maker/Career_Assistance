import re

with open('app/services/gemini_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

new_text_func = """def _sync_generate_text(prompt: str) -> str:
    \"\"\"Blocking Gemini call â€” always run in executor thread.\"\"\"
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
        
    return str(last_error)"""

content = re.sub(
    r'def _sync_generate_text\(prompt: str\) -> str:.*?async def generate_json_response',
    new_text_func + '\n\n\nasync def generate_json_response',
    content,
    flags=re.DOTALL
)

with open('app/services/gemini_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
