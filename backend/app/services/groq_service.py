import json
from groq import Groq
from app.config import settings

client = Groq(api_key=settings.GROQ_API_KEY)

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
    
    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert technical interviewer."},
                {"role": "user", "content": prompt}
            ],
            model="llama3-70b-8192"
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
    {
        "score": <integer from 0 to 10>,
        "feedback": "<string with comprehensive feedback covering strengths, weaknesses, and improvement tips>",
        "is_correct": <boolean true or false if it fundamentally answers the question>,
        "correct_answer": "<string providing the ideal/correct answer>"
    }
    """
    
    try:
        response = client.chat.completions.create(
            messages=[
                {"role": "system", "content": "You are an expert interviewer. Provide constructive, professional feedback."},
                {"role": "user", "content": evaluation_prompt}
            ],
            model="llama3-70b-8192"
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
            "score": 0,
            "feedback": "Evaluation failed due to an AI error.",
            "is_correct": False,
            "correct_answer": "N/A"
        }
