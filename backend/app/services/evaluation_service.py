import re
from typing import List, Optional


STOPWORDS = {
    "the", "a", "an", "and", "or", "to", "of", "in", "on", "for", "is", "are", "was",
    "were", "with", "as", "by", "at", "from", "that", "this", "it", "be", "can", "will",
    "using", "use", "used", "into", "through", "your", "their", "its", "about", "what",
}


def _tokenize(text: str) -> List[str]:
    if not text:
        return []
    clean = re.sub(r"[^a-z0-9\s]", " ", text.lower())
    tokens = [t for t in clean.split() if t and t not in STOPWORDS]
    return tokens


def _merge_reference_tokens(
    expected_answer: str,
    keywords: Optional[List[str]],
    topic: Optional[str],
    skills: Optional[List[str]],
    jd_tags: Optional[List[str]],
) -> List[str]:
    ref = []
    ref.extend(_tokenize(expected_answer))
    for kw in keywords or []:
        ref.extend(_tokenize(kw))
    if topic:
        ref.extend(_tokenize(topic))
    for skill in skills or []:
        ref.extend(_tokenize(skill))
    for tag in jd_tags or []:
        ref.extend(_tokenize(tag))
    return ref


async def evaluate_answer(
    question: str,
    expected_answer: str,
    user_answer: str,
    keywords: Optional[List[str]] = None,
    topic: Optional[str] = None,
    skills: Optional[List[str]] = None,
    jd_tags: Optional[List[str]] = None,
    resume_text: Optional[str] = None,
):
    answer_tokens = _tokenize(user_answer)

    resume_match_score = 0
    if resume_text and resume_text.strip():
        resume_tokens = _tokenize(resume_text)
        # Derive a small "resume keyword" set from the most frequent tokens.
        # This keeps scoring stable and avoids the resume becoming an overwhelming reference.
        freq = {}
        for t in resume_tokens:
            if len(t) < 3:
                continue
            freq[t] = freq.get(t, 0) + 1
        resume_keywords = [t for t, _ in sorted(freq.items(), key=lambda kv: kv[1], reverse=True)[:60]]
        resume_set = set(resume_keywords)
        ans_set_for_resume = set(answer_tokens)
        overlap_resume = resume_set.intersection(ans_set_for_resume)
        # Normalize by a capped denominator so scores are comparable across resumes.
        denom = max(min(len(resume_set), 30), 1)
        resume_match_score = int(round((len(overlap_resume) / denom) * 100))
        resume_match_score = max(0, min(100, resume_match_score))

    if not user_answer or user_answer.strip().lower() in {"(no answer)", "(no answer recorded)", "(skipped)"}:
        return {
            "score": 0,
            "feedback": "No answer recorded. Provide a concise definition and a simple example next time.",
            "is_correct": False,
            "match_score": 0,
            "resume_match_score": resume_match_score,
        }

    # Add the question itself as a weak reference signal so scoring varies by question
    # even when expected_answer/keywords are sparse.
    reference_tokens = _merge_reference_tokens(expected_answer, keywords, topic, skills, jd_tags)
    reference_tokens.extend(_tokenize(question))

    if not reference_tokens:
        return {
            "score": 5,
            "feedback": "Answer recorded. Add more technical details and key terms to strengthen it.",
            "is_correct": len(answer_tokens) >= 4,
            "match_score": 0,
            "resume_match_score": resume_match_score,
        }

    ref_set = set(reference_tokens)
    ans_set = set(answer_tokens)
    overlap = ref_set.intersection(ans_set)

    match_ratio = len(overlap) / max(len(ref_set), 1)
    match_score = int(round(match_ratio * 100))

    keyword_hit = False
    if keywords:
        keyword_tokens = set()
        for kw in keywords:
            keyword_tokens.update(_tokenize(kw))
        keyword_hit = len(keyword_tokens.intersection(ans_set)) > 0

    is_correct = match_ratio >= 0.2 or keyword_hit
    if len(answer_tokens) < 3:
        is_correct = False

    raw_score = int(round(match_ratio * 10))
    if keyword_hit and raw_score < 4:
        raw_score = 4
    score = max(0, min(10, raw_score))

    missing_terms = [t for t in sorted(ref_set) if t not in overlap][:4]
    if is_correct:
        feedback = "Good coverage of key concepts. "
        if missing_terms:
            feedback += f"Consider adding: {', '.join(missing_terms)}."
        else:
            feedback += "Your answer matched the expected points well."
    else:
        feedback = "Answer missed key concepts. "
        if missing_terms:
            feedback += f"Include terms like: {', '.join(missing_terms)}."
        else:
            feedback += "Try to be more specific and use domain keywords."

    # Light resume alignment note + small bonus (never a penalty)
    if resume_match_score > 0:
        if resume_match_score >= 35 and len(answer_tokens) >= 5:
            score = min(10, score + 2)
            feedback += " Also aligned well with your resume." 
        elif resume_match_score >= 20 and len(answer_tokens) >= 4:
            score = min(10, score + 1)
            feedback += " Also referenced points from your resume." 
        else:
            feedback += " Try referencing one concrete project/skill from your resume." 

    return {
        "score": score,
        "feedback": feedback,
        "is_correct": is_correct,
        "match_score": match_score,
        "resume_match_score": resume_match_score,
    }
