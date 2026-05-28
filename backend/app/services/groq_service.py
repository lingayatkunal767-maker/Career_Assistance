import json
from groq import Groq
from app.config import settings

client = Groq(api_key=settings.GROQ_API_KEY)

from app.utils.dataset_loader import get_recommended_questions

def generate_interview_questions(resume: str, role: str, num_questions: int = 5) -> list[str]:
    """Generates a list of interview questions based on resume and role."""
    
    prompt = f"""
    You are an expert technical interviewer.
    
    Candidate Resume:
    {resume}
    
    Selected Role:
    {role}
    
    Generate {num_questions} interview questions:
    - Include beginner to advanced questions.
    - Base some questions on the resume provided.
    - Include both technical and behavioral/HR questions.
    
    IMPORTANT CONSTRAINTS FOR VOICE AI:
    - Keep EACH question very short, concise, and conversational.
    - Maximum 2 sentences per question.
    - Maximum 25 words per question. 
    (Long questions will cause the Voice Synthesis to cut off mid-way).

    Output ONLY a valid JSON array of strings containing the questions, and nothing else.
    """
    
    
    # Try to load some questions from dataset to mix with LLM questions
    dataset_questions = get_recommended_questions(role, limit=2)
    dataset_prompt = ""
    if dataset_questions:
        dataset_prompt = "\n\nHere are some required highly-relevant questions from our dataset you MUST include:\n"
        for i, dq in enumerate(dataset_questions):
            dataset_prompt += f"{i+1}. {dq}\n"
            
    prompt += dataset_prompt

    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert technical interviewer."},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.3-70b-versatile"
        )
        
        content = response.choices[0].message.content
        
        # Clean up possible markdown wrappers
        if content.startswith("```json"):
            content = content[7:]
        if content.startswith("```"):
            content = content[3:]
        if content.endswith("```"):
            content = content[:-3]
            
        questions = json.loads(content.strip())
        return questions
    except Exception as e:
        print("Error generating questions with Groq:", e)
        # Fallback questions
        return [
            "Could you explain your background and experience?",
            f"What makes you a good fit for the {role} role?",
            "Describe a challenging technical problem you solved."
        ]

def evaluate_interview_answer(question: str, answer: str) -> dict:
    """Evaluates an answer and provides a score out of 10 along with feedback."""
    
    evaluation_prompt = f"""
    Question:
    {question}

    Candidate Answer:
    {answer}

    Evaluate the answer based on:
    1. Technical Accuracy
    2. Communication
    3. Confidence
    4. Completeness

    Give:
    - score out of 10
    - strengths
    - weaknesses
    - improvement tips
    
    Output ONLY a valid JSON object matching this schema, and nothing else (no markdown wrappers):
    {{
        "technical_accuracy": <integer from 0 to 10>,
        "communication": <integer from 0 to 10>,
        "confidence": <integer from 0 to 10>,
        "problem_solving": <integer from 0 to 10>,
        "completeness": <integer from 0 to 10>,
        "overall_score": <integer from 0 to 50>,
        "strengths": ["<string>", "<string>"],
        "weaknesses": ["<string>", "<string>"],
        "feedback": "<string providing constructive professional feedback>",
        "ideal_answer": "<string providing the ideal/correct answer>"
    }}
    """
    
    


    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert interviewer. Provide constructive, professional feedback and rate exactly as requested."},
                {"role": "user", "content": evaluation_prompt}
            ],
            model="llama-3.3-70b-versatile"
        )
        
        content = response.choices[0].message.content
        
        # Clean up possible markdown wrappers
        if content.startswith("```json"):
            content = content[7:]
        if content.startswith("```"):
            content = content[3:]
        if content.endswith("```"):
            content = content[:-3]
            
        return json.loads(content.strip())
    except Exception as e:
        print("Error evaluating with Groq:", e)
        return {
            "technical_accuracy": 0,
            "communication": 0,
            "confidence": 0,
            "problem_solving": 0,
            "completeness": 0,
            "overall_score": 0,
            "strengths": [],
            "weaknesses": [],
            "feedback": "Evaluation failed due to an AI error.",
            "ideal_answer": "N/A"
        }

def generate_session_feedback(results: list[dict]) -> str:
    """Generates a short conversational summary based on all answers in the session."""
    prompt = "Here are the candidate's answers and evaluations:\n\n"
    for r in results:
        prompt += f"Q: {r.get('question', '')}\nA: {r.get('answer', '')}\nScore: {r.get('overall_score', 0)}/50\nFeedback: {r.get('feedback', '')}\n\n"
    
    prompt += """
    Based on the entire interview performance, generate a short, concise voice feedback script (max 3-4 sentences).
    Speak directly to the candidate as a helpful AI coach.
    Focus on:
    1. What they need to improve.
    2. Specific technical words or concepts they should practice using.
    Keep it conversational for text-to-speech. Do not use markdown or bullet points.
    """
    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert interviewer giving a final verbal summary."},
                {"role": "user", "content": prompt}
            ],
            model="llama-3.3-70b-versatile"
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print("Error generating session feedback:", e)
        return "Thank you for completing the interview. Check your dashboard for detailed feedback and areas to improve."
