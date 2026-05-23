import os
import shutil
import uuid
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.services.groq_service import generate_interview_questions, evaluate_interview_answer
from app.services.audio_service import transcribe_audio
from app.utils.pdf_parser import extract_text_from_pdf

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
