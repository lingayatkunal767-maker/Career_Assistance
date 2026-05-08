from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.services.resume_service import analyze_resume
from app.database.supabase import supabase
import os
import shutil

router = APIRouter(prefix="/resume", tags=["resume"])

UPLOAD_DIR = "uploads/resumes"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/analyze")
async def analyze_resume_endpoint(
    clerk_id: str = Form(...),
    job_description: str = Form(...),
    file: UploadFile = File(...)
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
    file_path = os.path.join(UPLOAD_DIR, f"{clerk_id}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Analyze resume using Gemini
    analysis_result = await analyze_resume(file_path, job_description)
    
    # Store in Supabase
    try:
        supabase.table("resumes").insert({
            "clerk_id": clerk_id,
            "file_url": file_path,
            "parsed_text": str(analysis_result),
            "skills_extracted": analysis_result.get("matched_skills", [])
        }).execute()
    except Exception as e:
        print("Supabase error:", e)
        # Continue even if DB insertion fails
        
    return {"status": "success", "analysis": analysis_result}
