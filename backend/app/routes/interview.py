from fastapi import APIRouter, HTTPException
from app.schemas.base_schemas import InterviewSessionCreate, InterviewAnswerSubmit
from app.services.question_service import generate_questions
from app.database.supabase import supabase

router = APIRouter(prefix="/interview", tags=["interview"])

@router.post("/start")
async def start_interview(session_data: InterviewSessionCreate):
    try:
        # Create a session in DB
        db_response = supabase.table("interview_sessions").insert({
            "clerk_id": session_data.clerk_id,
            "target_role": session_data.target_role,
            "target_company": session_data.target_company,
            "difficulty": session_data.difficulty,
            "status": "started"
        }).execute()
        
        session_id = db_response.data[0]["id"]
        
        # Generate Questions
        questions = await generate_questions(
            role=session_data.target_role, 
            experience_level=session_data.difficulty
        )
        
        # Insert Questions into DB
        questions_to_insert = []
        for q in questions:
            questions_to_insert.append({
                "session_id": session_id,
                "question_text": q["question"],
                "expected_answer": q["expected_answer"]
            })
            
        if questions_to_insert:
            supabase.table("interview_questions").insert(questions_to_insert).execute()
            
        return {
            "session_id": session_id,
            "questions": questions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/submit-answer")
async def submit_answer(answer_data: InterviewAnswerSubmit):
    from app.services.evaluation_service import evaluate_answer
    
    try:
        # Get question from DB
        q_response = supabase.table("interview_questions").select("*").eq("id", answer_data.question_id).execute()
        if not q_response.data:
            raise HTTPException(status_code=404, detail="Question not found")
            
        question = q_response.data[0]
        
        # Evaluate
        eval_result = await evaluate_answer(
            question["question_text"], 
            question["expected_answer"], 
            answer_data.user_answer
        )
        
        # Update DB
        supabase.table("interview_questions").update({
            "user_answer": answer_data.user_answer,
            "score": eval_result.get("score", 0),
            "feedback": eval_result.get("feedback", "")
        }).eq("id", answer_data.question_id).execute()
        
        return eval_result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
