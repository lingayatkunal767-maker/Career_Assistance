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

    Analyze the resume against the job description and give:
    1. Weaknesses
    2. Missing skills
    3. Improvement suggestions
    4. Resume optimization tips

    Use simple language. Format your response nicely using bullet points.
    """
    
    # We use Gemini instead of OpenAI to align with the existing project setup
    # and reuse the existing API key.
    response = await generate_text_response(prompt)
    return response
