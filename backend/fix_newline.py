import re

with open('app/services/gemini_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('full_prompt = prompt + "\nReturn ONLY valid JSON. Do not use markdown blocks."', 'full_prompt = prompt + "\\nReturn ONLY valid JSON. Do not use markdown blocks."')

with open('app/services/gemini_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
