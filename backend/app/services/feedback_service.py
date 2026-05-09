from collections import Counter
from app.database.supabase import supabase


def _top_topics(items, count=3):
    topics = [q.get("topic") for q in items if q.get("topic")]
    if not topics:
        return []
    return [t for t, _ in Counter(topics).most_common(count)]


async def generate_final_feedback(session_id: str):
    response = supabase.table("interview_questions").select(
        "question_text, user_answer, score, is_correct, topic"
    ).eq("session_id", session_id).execute()
    questions = response.data

    if not questions:
        return {"error": "No questions found for this session"}

    total_score = sum(q.get("score", 0) or 0 for q in questions)
    max_score = len(questions) * 10
    overall_score = int(round((total_score / max_score) * 100)) if max_score else 0

    correct = [q for q in questions if q.get("is_correct")]
    wrong = [q for q in questions if not q.get("is_correct")]

    strengths = _top_topics(correct)
    weaknesses = _top_topics(wrong)

    recommendations = "Focus on clarifying core definitions and include key domain terms. "
    if weaknesses:
        recommendations += f"Prioritize practice on: {', '.join(weaknesses)}."
    else:
        recommendations += "Keep practicing to improve depth and confidence."

    feedback_result = {
        "overall_score": overall_score,
        "correct_count": len(correct),
        "wrong_count": len(wrong),
        "total_score": total_score,
        "max_score": max_score,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
    }

    supabase.table("interview_sessions").update({
        "status": "completed",
        "score": overall_score,
        "feedback": str(feedback_result)
    }).eq("id", session_id).execute()

    return feedback_result
