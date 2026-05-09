from app.services.gemini_service import generate_json_response
from app.utils.pdf_parser import extract_text_from_pdf
import os

async def analyze_resume(file_path: str, job_description: str):
    text = extract_text_from_pdf(file_path)
    
    prompt = f"""
    You are an expert ATS (Applicant Tracking System) and technical recruiter.
    Analyze the following resume against the job description.
    Provide a JSON response with the following format:
    {{
        "score": 0-100,
        "matched_skills": ["skill1", "skill2"],
        "missing_skills": ["skill3", "skill4"],
        "recommendations": "string summarizing how to improve"
    }}
    
    Resume Text:
    {text}
    
    Job Description:
    {job_description}
    """
    
    result = await generate_json_response(prompt)
    return result
