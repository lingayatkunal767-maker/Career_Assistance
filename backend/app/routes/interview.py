import os
import shutil
import uuid
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.groq_service import generate_interview_questions, evaluate_interview_answer
from app.services.audio_service import transcribe_audio
from app.utils.pdf_parser import extract_text_from_pdf
from app.database.supabase import supabase

# In-memory store for session answers if Supabase fails or isn't set up
SESSION_RESULTS = {}

router = APIRouter()

class StartInterviewRequest(BaseModel):
    clerk_id: str
    target_role: str
    target_company: Optional[str] = None
    difficulty: Optional[str] = "medium"

@router.post("/start-with-resume")
async def start_with_resume(
    clerk_id: str = Form(...),
    target_role: str = Form(...),
    target_company: Optional[str] = Form(None),
    difficulty: Optional[str] = Form("medium"),
    resume: UploadFile = File(...)
):
    try:
        os.makedirs("temp_resumes", exist_ok=True)
        file_location = f"temp_resumes/{resume.filename}"
        with open(file_location, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)
            
        resume_text = extract_text_from_pdf(file_location)
        if os.path.exists(file_location):
            os.remove(file_location)
            
        questions = generate_interview_questions(
            resume=resume_text,
            role=target_role,
            num_questions=5
        )
        
        # Return a dummy session ID since we bypass DB for this updated simplified version
        session_id = str(uuid.uuid4())
        
        if supabase:
            try:
                supabase.table("interview_sessions").insert({
                    "id": session_id,
                    "clerk_id": clerk_id,
                    "target_role": target_role,
                    "target_company": target_company,
                    "difficulty": difficulty,
                    "status": "started"
                }).execute()
            except Exception as db_err:
                print("Failed to insert interview_session into Supabase:", db_err)
        
        return {
            "session_id": session_id,
            "questions": questions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/start")
async def start_interview(req: StartInterviewRequest):
    try:
        questions = generate_interview_questions(
            resume="No resume provided",
            role=req.target_role,
            num_questions=5
        )
        
        session_id = str(uuid.uuid4())
        
        if supabase:
            try:
                supabase.table("interview_sessions").insert({
                    "id": session_id,
                    "clerk_id": req.clerk_id,
                    "target_role": req.target_role,
                    "target_company": req.target_company,
                    "difficulty": req.difficulty,
                    "status": "started"
                }).execute()
            except Exception as db_err:
                print("Failed to insert interview_session into Supabase:", db_err)

        return {
            "session_id": session_id,
            "questions": questions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class QuestionRequest(BaseModel):
    role: str
    resume_text: str
    num_questions: int = 5

class TextEvaluationRequest(BaseModel):
    question: str
    answer: str

class SubmitAnswerRequest(BaseModel):
    session_id: Optional[str] = None
    clerk_id: Optional[str] = None
    resume_used: Optional[bool] = False
    question_id: Optional[str] = None
    question_text: str
    expected_answer: Optional[str] = ""
    keywords: Optional[list[str]] = []
    topic: Optional[str] = None
    skills: Optional[list[str]] = []
    jd_tags: Optional[list[str]] = []
    user_answer: str

@router.post("/submit-answer")
async def submit_answer(req: SubmitAnswerRequest):
    """Evaluates the submitted answer using Groq mapped to the frontend's expected format."""
    try:
        evaluation = evaluate_interview_answer(
            question=req.question_text,
            answer=req.user_answer
        )
        
        # Ensure in-memory list exists
        if req.session_id:
            if req.session_id not in SESSION_RESULTS:
                SESSION_RESULTS[req.session_id] = []
                
            answer_data = {
                "id": str(uuid.uuid4()),
                "session_id": req.session_id,
                "question": req.question_text,
                "answer": req.user_answer,
                "technical_accuracy": evaluation.get("technical_accuracy", 0),
                "communication": evaluation.get("communication", 0),
                "confidence": evaluation.get("confidence", 0),
                "problem_solving": evaluation.get("problem_solving", 0),
                "completeness": evaluation.get("completeness", 0),
                "overall_score": evaluation.get("overall_score", 0),
                "feedback": evaluation.get("feedback", ""),
                "strengths": evaluation.get("strengths", []),
                "weaknesses": evaluation.get("weaknesses", []),
                "ideal_answer": evaluation.get("ideal_answer", "")
            }
            SESSION_RESULTS[req.session_id].append(answer_data)

        # Save to Supabase (Answers table)
        if supabase and req.session_id:
            try:
                supabase.table("answers").insert(answer_data).execute()
            except Exception as db_err:
                print("Failed to save answer to Supabase:", db_err)

        return evaluation
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate-questions")
async def generate_questions(req: QuestionRequest):
    """Generates interview questions based on the candidate's role and resume."""
    try:
        questions = generate_interview_questions(
            resume=req.resume_text,
            role=req.role,
            num_questions=req.num_questions
        )
        return {"questions": questions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/evaluate-text")
async def evaluate_text_answer(req: TextEvaluationRequest):
    """Evaluates an English text answer to an interview question."""
    try:
        evaluation = evaluate_interview_answer(
            question=req.question,
            answer=req.answer
        )
        return evaluation
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/evaluate-audio")
async def evaluate_audio_answer(
    question: str = Form(...),
    audio_file: UploadFile = File(...)
):
    """
    Receives an audio file, transcribes it using Whisper,
    and then evaluates the transcribed answer using Groq.
    """
    try:
        os.makedirs("temp_audio", exist_ok=True)
        file_location = f"temp_audio/{audio_file.filename}"
        
        # Save the uploaded audio file temporarily
        with open(file_location, "wb") as buffer:
            shutil.copyfileobj(audio_file.file, buffer)
            
        # Transcribe audio to text
        transcribed_text = transcribe_audio(file_location)
        
        # Clean up the file
        if os.path.exists(file_location):
            os.remove(file_location)
            
        if not transcribed_text or len(transcribed_text.strip()) == 0:
            return {
                "transcription": "",
                "evaluation": {
                    "score": 0,
                    "feedback": "Could not hear or transcribe any answer. Please try again.",
                    "strengths": "N/A",
                    "weaknesses": "No speech detected",
                    "tips": "Speak clearly into the microphone."
                }
            }
            
        # Get evaluation from Groq
        evaluation = evaluate_interview_answer(
            question=question,
            answer=transcribed_text
        )
        
        return {
            "transcription": transcribed_text,
            "evaluation": evaluation
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audio evaluation failed: {str(e)}")


@router.get("/session/{session_id}/results")
async def get_session_results(session_id: str):
    """Fetches the session answers for the dashboard."""
    try:
        from app.database.supabase import supabase
        
        # Try fetching from Supabase first
        if supabase:
            try:
                res = supabase.table("answers").select("*").eq("session_id", session_id).execute()
                if res.data:
                    return {"session_id": session_id, "answers": res.data}
            except Exception as db_err:
                print("Failed to fetch answers from Supabase, falling back to memory:", db_err)
                
        # Fallback to in-memory store
        answers = SESSION_RESULTS.get(session_id, [])
        return {"session_id": session_id, "answers": answers}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/session/{session_id}/feedback")
async def get_session_summary_feedback(session_id: str):
    """Generates a conversational overall feedback for the session."""
    try:
        from app.database.supabase import supabase
        answers = []
        if supabase:
            try:
                res = supabase.table("answers").select("*").eq("session_id", session_id).execute()
                if res.data:
                    answers = res.data
            except Exception:
                pass
                
        if not answers:
            answers = SESSION_RESULTS.get(session_id, [])
            
        from app.services.groq_service import generate_session_feedback
        summary = generate_session_feedback(answers)

        if answers:
            total_score = sum(float(a.get("overall_score", 0)) for a in answers)
            max_score = len(answers) * 50
            avg_score = round((total_score / max_score) * 100) if max_score > 0 else 0
        else:
            avg_score = 0
            
        if supabase:
            try:
                supabase.table("interview_sessions").update({
                    "status": "completed",
                    "score": avg_score,
                    "feedback": summary
                }).eq("id", session_id).execute()
            except Exception as e:
                print("Failed to update interview_session in Supabase:", e)
                
        return {"feedback": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
