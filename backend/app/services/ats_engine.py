from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np

def calculate_ats_score(resume_text: str, job_description: str) -> float:
    """Calculate ATS score using TF-IDF and cosine similarity."""
    vectorizer = TfidfVectorizer()
    try:
        tfidf_matrix = vectorizer.fit_transform([resume_text, job_description])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
        score = similarity[0][0] * 100
        return float(max(0.0, min(100.0, round(score, 2))))
    except Exception as e:
        print(f"Error calculating ATS score: {e}")
        return 0.0

def find_missing_skills(resume_skills: list, job_skills: list) -> list:
    """Find skills present in the job description but missing from the resume."""
    missing = []
    for skill in job_skills:
        if skill not in resume_skills:
            missing.append(skill)
    return missing
