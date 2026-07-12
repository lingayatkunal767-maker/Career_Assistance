from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np

def calculate_ats_score(resume_text: str, job_description: str, resume_skills: list = None, job_skills: list = None) -> float:
    """Calculate ATS score using TF-IDF and cosine similarity, weighted with skill matching."""
    vectorizer = TfidfVectorizer(stop_words='english')
    try:
        tfidf_matrix = vectorizer.fit_transform([resume_text, job_description])
        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
        text_score = similarity[0][0] * 100

        skill_score = 0.0
        if resume_skills is not None and job_skills is not None and len(job_skills) > 0:
            resume_skills_lower = [s.lower() for s in resume_skills]
            matched_skills = [skill for skill in job_skills if skill.lower() in resume_skills_lower]
            skill_score = (len(matched_skills) / len(job_skills)) * 100
            
            # Combine scores: 70% skill matching, 30% overall text similarity
            score = (text_score * 0.3) + (skill_score * 0.7)
        else:
            score = text_score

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
