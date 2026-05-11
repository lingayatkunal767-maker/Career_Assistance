try:
    from sentence_transformers import SentenceTransformer
    from sklearn.metrics.pairwise import cosine_similarity
    import numpy as np
    
    # Load the model once
    model = SentenceTransformer('all-MiniLM-L6-v2')
except Exception as e:
    print(f"Error loading sentence-transformers or sklearn: {e}")
    model = None

def calculate_ats_score(resume_text: str, job_description: str) -> float:
    """Calculate ATS score using Sentence Transformers embeddings."""
    if not model:
        # Fallback to a basic TF-IDF if model fails to load
        from sklearn.feature_extraction.text import TfidfVectorizer
        vectorizer = TfidfVectorizer()
        try:
            tfidf_matrix = vectorizer.fit_transform([resume_text, job_description])
            similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])
            return float(round(similarity[0][0] * 100, 2))
        except Exception:
            return 0.0

    # Generate embeddings
    embeddings = model.encode([resume_text, job_description])
    
    # Calculate cosine similarity
    similarity = cosine_similarity(
        embeddings[0].reshape(1, -1),
        embeddings[1].reshape(1, -1)
    )
    
    score = round(similarity[0][0] * 100, 2)
    # Ensure score is between 0 and 100
    return float(max(0.0, min(100.0, score)))

def find_missing_skills(resume_skills: list, job_skills: list) -> list:
    """Find skills present in the job description but missing from the resume."""
    missing = []
    for skill in job_skills:
        if skill not in resume_skills:
            missing.append(skill)
    return missing
