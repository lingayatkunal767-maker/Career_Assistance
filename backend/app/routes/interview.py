from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from app.schemas.base_schemas import InterviewSessionCreate, InterviewAnswerSubmit
from app.services.question_service import generate_questions, generate_questions_from_resume, seed_question_bank
from app.services.skill_extractor import extract_skills
from app.utils.pdf_parser import extract_text_from_pdf
from app.services.interview_context import get_resume_keywords, get_resume_text, set_resume_context
import random
import uuid
import os
import shutil

router = APIRouter(prefix="/interview", tags=["interview"])

UPLOAD_DIR = os.path.join("uploads", "resumes")
os.makedirs(UPLOAD_DIR, exist_ok=True)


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

        intro_question = {
            "question": "Please introduce yourself and highlight the experience most relevant to this role.",
            "expected_answer": "A concise summary of background, skills, and impact.",
            "keywords": ["introduction", "experience", "skills", "impact"],
            "topic": "introduction",
            "skills": [],
            "jd_tags": [],
        }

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
        core_count = max(question_count - 1, 1)
        questions = await generate_questions(
            role=session_data.target_role,
            experience_level=session_data.difficulty,
            count=core_count,
        )
        questions = [intro_question] + questions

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


@router.post("/start-with-resume")
async def start_interview_with_resume(
    clerk_id: str = Form(...),
    target_role: str = Form(...),
    target_company: str = Form(None),
    difficulty: str = Form("mid-level"),
    resume: UploadFile = File(...),
):
    try:
        if not resume.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF resumes are supported")

        supabase = _get_supabase()
        session_id = str(uuid.uuid4())
        db_error = None

        intro_question = {
            "question": "Please introduce yourself and highlight the experience most relevant to this role.",
            "expected_answer": "A concise summary of background, skills, and impact.",
            "keywords": ["introduction", "experience", "skills", "impact"],
            "topic": "introduction",
            "skills": [],
            "jd_tags": [],
        }

        # Save resume locally for parsing
        safe_name = os.path.basename(resume.filename)
        file_path = os.path.join(UPLOAD_DIR, f"{clerk_id}_{safe_name}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)

        resume_text = extract_text_from_pdf(file_path)
        resume_keywords = extract_skills(resume_text or "")

        # --- Try to persist session to DB (non-fatal) ---
        if supabase is not None:
            try:
                db_response = supabase.table("interview_sessions").insert({
                    "clerk_id": clerk_id,
                    "target_role": target_role,
                    "target_company": target_company,
                    "difficulty": difficulty,
                    "status": "started",
                }).execute()

                if db_response.data and len(db_response.data) > 0:
                    session_id = db_response.data[0]["id"]
            except Exception as e:
                db_error = str(e)
                print(f"[Interview] DB session insert skipped (table may not exist): {db_error}")

        # --- Generate Questions (resume-driven) ---
        question_count = random.randint(5, 8)
        core_count = max(question_count - 1, 1)
        resume_questions = await generate_questions_from_resume(
            role=target_role,
            experience_level=difficulty,
            resume_text=resume_text,
            count=core_count,
            target_company=target_company,
        )
        questions = [intro_question] + resume_questions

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
            "resume_used": True,
        }

        # Cache resume text for this session so submit-answer can score against it.
        # Best-effort only (in-memory, per backend process).
        try:
            set_resume_context(
                session_id=session_id,
                clerk_id=clerk_id,
                resume_text=resume_text,
                resume_keywords=resume_keywords,
            )
        except Exception as e:
            print(f"[Interview] Resume context cache skipped: {e}")

        # Persist resume text + extracted skills to Supabase (best-effort).
        # This makes scoring work even if the in-memory cache is lost.
        if supabase is not None and resume_text:
            try:
                supabase.table("resumes").insert({
                    "clerk_id": clerk_id,
                    "parsed_text": resume_text,
                    "skills_extracted": resume_keywords,
                    "file_url": "local_upload" # Fallback value because file_url is completely NOT NULL
                }).execute()
            except Exception as e:
                print(f"[Interview] Resume DB insert skipped: {e}")

        if db_error:
            result["warning"] = "Session not saved to DB. Run fix_all_tables.sql in Supabase SQL Editor."

        return result
    except HTTPException:
        raise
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
        resume_text = None
        resume_keywords = []
        session_id = answer_data.session_id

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
        else:
            # If we fetched the question from DB, we can derive session_id from it.
            session_id = session_id or question.get("session_id")

        # --- Fetch resume context (best-effort) ---
        # 1) Prefer in-memory cache populated by start-with-resume
        resume_text = get_resume_text(session_id)
        resume_keywords = get_resume_keywords(session_id)

        # 2) If not available, try Supabase resumes table (latest by clerk_id or explicit resume_id)
        if (not resume_text or not resume_keywords) and supabase is not None:
            try:
                if answer_data.resume_id:
                    q = (
                        supabase.table("resumes")
                        .select("parsed_text, skills_extracted, clerk_id")
                        .eq("id", answer_data.resume_id)
                    )
                    if answer_data.clerk_id:
                        q = q.eq("clerk_id", answer_data.clerk_id)
                    r = q.limit(1).execute()
                    if r.data:
                        resume_text = resume_text or r.data[0].get("parsed_text")
                        resume_keywords = resume_keywords or (r.data[0].get("skills_extracted") or [])
                elif answer_data.clerk_id:
                    r = (
                        supabase.table("resumes")
                        .select("parsed_text, skills_extracted")
                        .eq("clerk_id", answer_data.clerk_id)
                        .order("created_at", desc=True)
                        .limit(1)
                        .execute()
                    )
                    if r.data:
                        resume_text = resume_text or r.data[0].get("parsed_text")
                        resume_keywords = resume_keywords or (r.data[0].get("skills_extracted") or [])
            except Exception as e:
                print(f"[Interview] Resume fetch skipped: {e}")

        # --- Evaluate answer ---
        eval_result = await evaluate_answer(
            question["question_text"],
            question.get("expected_answer", ""),
            answer_data.user_answer,
            keywords=question.get("reference_keywords") or answer_data.keywords,
            topic=question.get("topic") or answer_data.topic,
            skills=question.get("skills") or answer_data.skills,
            jd_tags=question.get("jd_tags") or answer_data.jd_tags,
            resume_text=resume_text if (answer_data.resume_used or answer_data.resume_id or resume_text) else None,
            resume_keywords=resume_keywords or None,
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
