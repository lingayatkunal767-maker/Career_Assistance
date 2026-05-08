from fastapi import APIRouter, HTTPException
from app.services.feedback_service import generate_final_feedback
from app.database.supabase import supabase

router = APIRouter(prefix="/feedback", tags=["feedback"])

@router.get("/{session_id}")
async def get_feedback(session_id: str):
    try:
        feedback = await generate_final_feedback(session_id)
        return {"status": "success", "feedback": feedback}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        
@router.get("/{session_id}/score")
async def get_score(session_id: str):
    try:
        response = supabase.table("interview_sessions").select("score, status").eq("id", session_id).execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="Session not found")
            
        return response.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
