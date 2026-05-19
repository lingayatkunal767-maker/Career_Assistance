import re

new_code = '''from app.services.gemini_service import generate_json_response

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
        prompt += f"\\nTarget Keywords: {', '.join(keywords)}"
    if resume_keywords:
        prompt += f"\\nCandidate's Known Skills/Keywords from Resume: {', '.join(resume_keywords)}\\nCheck if they leveraged these."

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

    score_out_of_10 = response.get("score", 0)
    
    return {
        "score": score_out_of_10,
        "feedback": response.get("feedback", "No specific feedback provided."),
        "correct_answer": response.get("correct_answer", expected_answer),
        "is_correct": response.get("is_correct", False),
        "match_score": score_out_of_10 * 10,
        "resume_match_score": 0,
        "resume_keyword_hits": response.get("resume_keyword_hits", []),
    }
'''

path = r'd:\Career_Assistance\backend\app\services\evaluation_service.py'
with open(path, 'r', encoding='utf-8') as f:
    text = f.read()

# Replace the evaluate_answer function
text = re.sub(r'async def evaluate_answer\(.*', new_code.strip(), text, flags=re.DOTALL)

with open(path, 'w', encoding='utf-8') as f:
    f.write(text)

print("Updated evaluation script successfully!")
