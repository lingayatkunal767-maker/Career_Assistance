from app.utils.keywords import SKILLS
import re

def extract_skills(text: str) -> list:
    text = text.lower()
    found_skills = []

    for skill in SKILLS:
        # Use regex for exact word boundary match to avoid partial matches
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, text):
            found_skills.append(skill)

    return list(set(found_skills))
