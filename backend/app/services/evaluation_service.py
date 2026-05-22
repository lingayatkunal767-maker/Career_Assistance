import re
from typing import List, Optional
from app.services.gemini_service import generate_json_response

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
        pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
        if re.search(pattern, text, flags=re.IGNORECASE):
            hits.append(str(kw))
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
    if not user_answer or user_answer.strip().lower() in {"(no answer)", "(no answer recorded)", "(skipped)"}:
        return {
            "score": 0,
            "feedback": "No answer recorded. Try to provide a concise definition and practical example next time.",
            "correct_answer": expected_answer or "A detailed explanation addressing the core topic.",
            "is_correct": False,
            "match_score": 0,
            "resume_match_score": 0,
            "resume_keyword_hits": []
        }

    prompt = f"""You are an expert AI Interviewer and Technical Coach evaluating a candidate's answer to an interview question.
You need to generate a score (0 to 10), detailed constructive feedback on where to improve, and a comprehensive correct answer.

Question: "{question}"
Candidate's Answer: "{user_answer}"
Expected Core Points: {expected_answer if expected_answer else "Not provided (use your expertise)."}
"""
    if keywords:
        prompt += f"\nTarget Keywords: {', '.join(keywords)}"
    if resume_keywords:
        prompt += f"\nCandidate's Known Skills/Keywords from Resume: {', '.join(resume_keywords)}\nCheck if they leveraged these."

    prompt += """
Based on the answer, provide an evaluation strictly matching this JSON schema:
{
  "score": <integer from 0 to 10 based on answer quality, correctness, and completeness>,
  "feedback": "<string: Provide constructive technical feedback focusing on what to improve, what was missed, and how the candidate can structure their answer better>",
  "is_correct": <boolean: true if the answer is fundamentally solid and answers the question well, false otherwise>,
  "correct_answer": "<string: Give an ideal, well-structured example correct answer so the candidate can learn. Write it in first person suitable for an interview>",
  "resume_keyword_hits": [<list of strings: extracted skills or keywords from their answer that match their resume/expected keywords>]
}
Return ONLY valid JSON.
"""

    response = await generate_json_response(prompt)

    if "error" in response:
        return {
            "score": 5,
            "feedback": f"Feedback unavailable due to AI Evaluation error: {response['error']}",
            "correct_answer": expected_answer or "An ideal answer would cover the essential points clearly.",
            "is_correct": len(user_answer.split()) > 10,
            "match_score": 50,
            "resume_match_score": 50,
            "resume_keyword_hits": []
        }

    raw_score = response.get("score", 0)
    score_out_of_10 = int(raw_score) if isinstance(raw_score, (int, float)) or (isinstance(raw_score, str) and raw_score.isdigit()) else 0
    
    return {
        "score": score_out_of_10,
        "feedback": response.get("feedback", "No specific feedback provided."),
        "correct_answer": response.get("correct_answer", expected_answer),
        "is_correct": response.get("is_correct", False),
        "match_score": score_out_of_10 * 10,
        "resume_match_score": 0,
        "resume_keyword_hits": response.get("resume_keyword_hits", []),
    }
