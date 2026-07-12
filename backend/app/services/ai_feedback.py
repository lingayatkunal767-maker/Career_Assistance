from app.services.gemini_service import generate_text_response

async def generate_feedback(
    ats_score: float,
    missing_skills: list,
    resume_text: str,
    job_description: str
) -> str:
    prompt = f"""
    ATS Score: {ats_score}

    Missing Skills:
    {missing_skills}

    Analyze the resume against the job description and provide a SHORT, highly actionable review. Do NOT give theoretical advice. Give specific instructions on what to change.

    Please structure your response strictly as follows:
    1. Key Missing Elements: (Briefly list what needs to be added to the resume, such as missing skills or experiences)
    2. What to Remove/Change: (Identify fluff, vague statements, or irrelevant info that should be deleted or rewritten)
    3. Actionable Guide: (2-3 bullet points telling the user EXACTLY how to rephrase or structure their experience to match the job)

    Keep it very concise, direct, and practical. Use bullet points.
    """
    
    # We use Gemini instead of OpenAI to align with the existing project setup
    # and reuse the existing API key.
    response = await generate_text_response(prompt)
    return response
