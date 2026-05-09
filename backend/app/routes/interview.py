from fastapi import APIRouter, HTTPException
from app.schemas.base_schemas import InterviewSessionCreate, InterviewAnswerSubmit
from app.services.question_service import generate_questions, seed_question_bank
import random
import uuid

router = APIRouter(prefix="/interview", tags=["interview"])


def _get_supabase():
    """Return supabase client, or None if not available."""
    try:
        from app.database.supabase import supabase
        return supabase
    except Exception:
        return None


@router.post("/start")
async def start_interview(session_data: InterviewSessionCreate):
    try:
        supabase = _get_supabase()
        session_id = str(uuid.uuid4())  # fallback local ID
        db_error = None

        # --- Try to persist session to DB (non-fatal) ---
        if supabase is not None:
            try:
                db_response = supabase.table("interview_sessions").insert({
                    "clerk_id": session_data.clerk_id,
                    "target_role": session_data.target_role,
                    "target_company": session_data.target_company,
                    "difficulty": session_data.difficulty,
                    "status": "started"
                }).execute()

                if db_response.data and len(db_response.data) > 0:
                    session_id = db_response.data[0]["id"]
            except Exception as e:
                db_error = str(e)
                print(f"[Interview] DB session insert skipped (table may not exist): {db_error}")

        # --- Generate Questions (always runs) ---
        question_count = random.randint(5, 8)
        questions = await generate_questions(
            role=session_data.target_role,
            experience_level=session_data.difficulty,
            count=question_count,
        )

        # --- Try to persist questions to DB (non-fatal) ---
        if supabase is not None and db_error is None:
            try:
                questions_to_insert = []
                for q in questions:
                    questions_to_insert.append({
                        "session_id": session_id,
                        "question_text": q.get("question"),
                        "expected_answer": q.get("expected_answer", ""),
                        "reference_keywords": q.get("keywords") or [],
                        "topic": q.get("topic"),
                        "skills": q.get("skills") or [],
                        "jd_tags": q.get("jd_tags") or [],
                        "question_bank_id": q.get("question_bank_id"),
                    })

                if questions_to_insert:
                    insert_response = (
                        supabase.table("interview_questions")
                        .insert(questions_to_insert)
                        .select("id, question_text, expected_answer, reference_keywords, topic, skills, jd_tags")
                        .execute()
                    )
                    if insert_response.data:
                        questions = [
                            {
                                "question_id": row.get("id"),
                                "question": row.get("question_text"),
                                "expected_answer": row.get("expected_answer", ""),
                                "keywords": row.get("reference_keywords") or [],
                                "topic": row.get("topic"),
                                "skills": row.get("skills") or [],
                                "jd_tags": row.get("jd_tags") or [],
                            }
                            for row in insert_response.data
                        ]
            except Exception as e:
                print(f"[Interview] DB question insert skipped: {e}")

        result = {
            "session_id": session_id,
            "questions": questions,
            "db_persisted": db_error is None and supabase is not None,
        }

        if db_error:
            result["warning"] = "Session not saved to DB. Run fix_all_tables.sql in Supabase SQL Editor."

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/seed-question-bank")
async def seed_question_bank_endpoint(force: bool = False):
    try:
        result = seed_question_bank(force=force)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/submit-answer")
async def submit_answer(answer_data: InterviewAnswerSubmit):
    from app.services.evaluation_service import evaluate_answer

    try:
        supabase = _get_supabase()
        question = None

        # --- Try to fetch question from DB (non-fatal) ---
        if supabase is not None:
            try:
                q_response = (
                    supabase.table("interview_questions")
                    .select("*")
                    .eq("id", answer_data.question_id)
                    .execute()
                )
                if q_response.data:
                    question = q_response.data[0]
            except Exception as e:
                print(f"[Interview] DB question fetch skipped: {e}")

        if question is None:
            # Use fields passed directly from frontend (works without DB)
            question = {
                "question_text": answer_data.question_text or "Interview question",
                "expected_answer": answer_data.expected_answer or "A comprehensive answer",
                "reference_keywords": answer_data.keywords or [],
                "topic": answer_data.topic,
                "skills": answer_data.skills or [],
                "jd_tags": answer_data.jd_tags or [],
            }

        # --- Evaluate answer ---
        eval_result = await evaluate_answer(
            question["question_text"],
            question.get("expected_answer", ""),
            answer_data.user_answer,
            keywords=question.get("reference_keywords") or answer_data.keywords,
            topic=question.get("topic") or answer_data.topic,
            skills=question.get("skills") or answer_data.skills,
            jd_tags=question.get("jd_tags") or answer_data.jd_tags,
        )

        # --- Try to update DB (non-fatal) ---
        if supabase is not None and question.get("id"):
            try:
                supabase.table("interview_questions").update({
                    "user_answer": answer_data.user_answer,
                    "score": eval_result.get("score", 0),
                    "feedback": eval_result.get("feedback", ""),
                    "is_correct": eval_result.get("is_correct"),
                    "match_score": eval_result.get("match_score", 0),
                }).eq("id", answer_data.question_id).execute()
            except Exception as e:
                print(f"[Interview] DB answer update skipped: {e}")

        return eval_result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
