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
    session_id: Optional[str] = None
    clerk_id: Optional[str] = None
    resume_id: Optional[str] = None
    resume_used: Optional[bool] = None
    user_answer: str
    question_text: Optional[str] = None     # pass directly if DB not available
    expected_answer: Optional[str] = None   # pass directly if DB not available
    keywords: Optional[List[str]] = None
    topic: Optional[str] = None
    skills: Optional[List[str]] = None
    jd_tags: Optional[List[str]] = None

class ResumeUploadRequest(BaseModel):
    clerk_id: str
    file_base64: str # Could also use multipart form data
