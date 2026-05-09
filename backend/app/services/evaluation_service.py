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
):
    if not user_answer or user_answer.strip().lower() in {"(no answer)", "(no answer recorded)", "(skipped)"}:
        return {
            "score": 0,
            "feedback": "No answer recorded. Provide a concise definition and a simple example next time.",
            "is_correct": False,
            "match_score": 0,
        }

    reference_tokens = _merge_reference_tokens(expected_answer, keywords, topic, skills, jd_tags)
    answer_tokens = _tokenize(user_answer)

    if not reference_tokens:
        return {
            "score": 5,
            "feedback": "Answer recorded. Add more technical details and key terms to strengthen it.",
            "is_correct": len(answer_tokens) >= 4,
            "match_score": 0,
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

    return {
        "score": score,
        "feedback": feedback,
        "is_correct": is_correct,
        "match_score": match_score,
    }
