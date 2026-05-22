import re

with open('app/services/evaluation_service.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace(
    'score_out_of_10 = response.get("score", 0)',
    'raw_score = response.get("score", 0)\n    score_out_of_10 = int(raw_score) if isinstance(raw_score, (int, float)) or (isinstance(raw_score, str) and raw_score.isdigit()) else 0'
)

with open('app/services/evaluation_service.py', 'w', encoding='utf-8') as f:
    f.write(content)
