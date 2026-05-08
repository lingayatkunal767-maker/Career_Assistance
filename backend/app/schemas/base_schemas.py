from pydantic import BaseModel
from typing import Optional, List

class UserSchema(BaseModel):
    clerk_id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class InterviewSessionCreate(BaseModel):
    clerk_id: str
    target_role: str
    target_company: Optional[str] = None
    difficulty: str = "medium"

class InterviewAnswerSubmit(BaseModel):
    question_id: str
    user_answer: str

class ResumeUploadRequest(BaseModel):
    clerk_id: str
    file_base64: str # Could also use multipart form data
