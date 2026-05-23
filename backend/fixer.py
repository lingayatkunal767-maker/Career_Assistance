with open('app/services/gemini_service.py', 'r', encoding='utf-8') as f:
    text = f.read()
import re
text = re.sub(r'full_prompt = prompt \+ "\nReturn ONLY valid', r'full_prompt = prompt + "\\nReturn ONLY valid', text)
with open('app/services/gemini_service.py', 'w', encoding='utf-8') as f:
    f.write(text)