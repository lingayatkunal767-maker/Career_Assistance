from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from app.services.parser import extract_text
from app.services.skill_extractor import extract_skills
from app.services.ats_engine import calculate_ats_score, find_missing_skills
from app.services.ai_feedback import generate_feedback
from app.utils.dataset_loader import get_recommended_questions
from app.database.supabase import supabase
import os
import shutil
import uuid

router = APIRouter(prefix="/resume", tags=["resume"])

TEMP_DIR = "temp_resumes"
os.makedirs(TEMP_DIR, exist_ok=True)
MAX_FILE_SIZE = 10 * 1024 * 1024

@router.post("/analyze")
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    clerk_id: Optional[str] = Form(None)
):
    if not resume.filename:
        raise HTTPException(status_code=400, detail="Resume file name is missing")

    safe_filename = os.path.basename(resume.filename)
    if not (safe_filename.lower().endswith(".pdf") or safe_filename.lower().endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only PDF or DOCX files are allowed")

    # Save to temp locally
    file_id = str(uuid.uuid4())
    temp_file_path = os.path.join(TEMP_DIR, f"{file_id}_{safe_filename}")
    
    with open(temp_file_path, "wb") as buffer:
        shutil.copyfileobj(resume.file, buffer)
        
    try:
        file_size = os.path.getsize(temp_file_path)
        if file_size == 0:
            raise HTTPException(status_code=400, detail="Uploaded resume is empty")
        if file_size > MAX_FILE_SIZE:
            raise HTTPException(status_code=413, detail="Resume file too large (max 10MB)")

        # Extract text
        resume_text = extract_text(temp_file_path)
        if not resume_text or not resume_text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from resume")
        
        # Extract Skills
        resume_skills = extract_skills(resume_text)
        job_skills = extract_skills(job_description)
        
        # Calculate ATS Score
        ats_score = calculate_ats_score(resume_text, job_description, resume_skills, job_skills)
        
        # Skill Gap Analysis
        missing_skills = find_missing_skills(resume_skills, job_skills)
        
        # AI Feedback
        ai_feedback = await generate_feedback(ats_score, missing_skills, resume_text, job_description)
        
        # Upload to Supabase Storage (don't use local storage permanently)
        file_url = None
        if supabase:
            try:
                # Make sure bucket exists, if not this will throw an error but we try to upload
                with open(temp_file_path, 'rb') as f:
                    supabase.storage.from_("resumes").upload(
                        path=f"{file_id}_{resume.filename}",
                        file=f,
                        file_options={"content-type": resume.content_type}
                    )
                file_url = supabase.storage.from_("resumes").get_public_url(f"{file_id}_{resume.filename}")
                
                # Save to Database
                supabase.table("resumes").insert({
                    "clerk_id": clerk_id if clerk_id else "anonymous",
                    "file_url": file_url,
                    "parsed_text": resume_text,
                    "skills_extracted": resume_skills,
                    "ats_score": ats_score,
                    "ai_feedback": ai_feedback,
                    "job_description": job_description
                }).execute()
            except Exception as db_err:
                print("Supabase storage/db error:", db_err)
                # It might fail if the bucket doesn't exist. We continue returning the analysis.

        # Retrieve Recommended Interview Questions directly from Datasets based on Missing Skills
        recommended_questions = get_recommended_questions(role="Software Engineer", limit=3, match_topics=missing_skills)

        return {
            "recommended_interview_questions": recommended_questions,
            "ats_score": ats_score,
            "resume_skills": resume_skills,
            "job_skills": job_skills,
            "missing_skills": missing_skills,
            "ai_feedback": ai_feedback,
            "file_url": file_url
        }
    except HTTPException:
        raise
    except Exception as exc:
        print("Resume analysis failed:", exc)
        raise HTTPException(status_code=500, detail="Resume analysis failed. Check backend logs.")
    finally:
        # Clean up temporary file
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
