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


def _count_keyword_hits(keywords: List[str], text: str) -> List[str]:
    if not keywords or not text:
        return []

    hits = []
    for kw in keywords:
        if not kw:
            continue
        escaped = re.escape(str(kw).strip())
        if not escaped:
            continue
        # Match whole token/phrase boundaries, including skills like "c++".
        pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
        if re.search(pattern, text, flags=re.IGNORECASE):
            hits.append(str(kw))
    # Deduplicate while preserving order
    seen = set()
    unique = []
    for h in hits:
        key = h.lower()
        if key in seen:
            continue
        seen.add(key)
        unique.append(h)
    return unique


async def evaluate_answer(
    question: str,
    expected_answer: str,
    user_answer: str,
    keywords: Optional[List[str]] = None,
    topic: Optional[str] = None,
    skills: Optional[List[str]] = None,
    jd_tags: Optional[List[str]] = None,
    resume_text: Optional[str] = None,
    resume_keywords: Optional[List[str]] = None,
):
    answer_tokens = _tokenize(user_answer)

    resume_match_score = 0
    resume_hits: List[str] = []

    # Primary mode: match extracted resume skills/keywords directly against the STT transcript.
    if resume_keywords:
        resume_hits = _count_keyword_hits(resume_keywords, user_answer or "")
        # Cap denominator so 1-3 skill mentions meaningfully change the score.
        denom = max(min(len(resume_keywords), 10), 1)
        resume_match_score = int(round((len(resume_hits) / denom) * 100))
        resume_match_score = max(0, min(100, resume_match_score))
    elif resume_text and resume_text.strip():
        # Fallback: approximate keywords from resume text if skills aren't available.
        resume_tokens = _tokenize(resume_text)
        freq = {}
        for t in resume_tokens:
            if len(t) < 3:
                continue
            freq[t] = freq.get(t, 0) + 1
        top_tokens = [t for t, _ in sorted(freq.items(), key=lambda kv: kv[1], reverse=True)[:60]]
        resume_set = set(top_tokens)
        overlap_resume = resume_set.intersection(set(answer_tokens))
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

    # Answer quality signal (helps avoid lots of ties when rounding to /10)
    quality = min(len(answer_tokens) / 40, 1.0)
    if re.search(r"\b\d+(?:\.\d+)?\b", user_answer or ""):
        quality = min(1.0, quality + 0.10)
    if re.search(r"\b(situation|task|action|result)\b", user_answer or "", flags=re.IGNORECASE):
        quality = min(1.0, quality + 0.10)
    quality_pct = int(round(quality * 100))

    ref_pct = int(round(match_ratio * 100))

    # Score is computed from real overlap:
    # - reference match (question/expected/keywords)
    # - resume keyword match (skills extracted from resume)
    # - quality (length + structure/metrics)
    if resume_keywords or (resume_text and resume_text.strip()):
        # Resume-first scoring: primarily based on resume keyword overlap with STT transcript.
        total_pct = (0.75 * resume_match_score) + (0.15 * ref_pct) + (0.10 * quality_pct)
    else:
        total_pct = (0.80 * ref_pct) + (0.20 * quality_pct)

    score = int(round(total_pct / 10))
    score = max(0, min(10, score))

    is_correct = (ref_pct >= 20 or resume_match_score >= 25) and len(answer_tokens) >= 4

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

    if resume_keywords or (resume_text and resume_text.strip()):
        if resume_hits:
            shown = ", ".join(resume_hits[:4])
            feedback += f" Resume keywords mentioned: {shown}."
        else:
            suggestions = ", ".join((resume_keywords or [])[:4])
            if suggestions:
                feedback += f" Try mentioning resume skills like: {suggestions}."

    return {
        "score": score,
        "feedback": feedback,
        "is_correct": is_correct,
        "match_score": match_score,
        "resume_match_score": resume_match_score,
        "resume_keyword_hits": resume_hits[:8],
    }
