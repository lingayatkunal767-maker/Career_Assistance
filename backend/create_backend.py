import os
import json

base_dir = r"d:\Career_Assistance\backend"

dirs = [
    "app/routes",
    "app/services",
    "app/models",
    "app/schemas",
    "app/database",
    "app/utils",
    "app/middleware",
    "app/constants",
    "uploads/resumes",
    "uploads/audio",
    "datasets",
    "tests",
]

for d in dirs:
    os.makedirs(os.path.join(base_dir, d), exist_ok=True)

files_with_content = {
    "app/main.py": """from fastapi import FastAPI
from app.routes import resume, interview, speech, feedback, health, auth

app = FastAPI(title="Career Assistance AI Backend")

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(interview.router)
app.include_router(speech.router)
app.include_router(feedback.router)
""",
    "app/config.py": """import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    SUPABASE_URL = os.getenv("SUPABASE_URL")
    SUPABASE_KEY = os.getenv("SUPABASE_KEY")
    CORS_ORIGINS = ["*"] # Adjust in production

settings = Settings()
""",
    "app/dependencies.py": """# FastAPI Dependencies
""",
    "app/routes/__init__.py": "",
    "app/routes/auth.py": """from fastapi import APIRouter
router = APIRouter(prefix="/auth", tags=["auth"])
""",
    "app/routes/resume.py": """from fastapi import APIRouter
router = APIRouter(prefix="/resume", tags=["resume"])
""",
    "app/routes/interview.py": """from fastapi import APIRouter
router = APIRouter(prefix="/interview", tags=["interview"])
""",
    "app/routes/speech.py": """from fastapi import APIRouter
router = APIRouter(prefix="/speech", tags=["speech"])
""",
    "app/routes/feedback.py": """from fastapi import APIRouter
router = APIRouter(prefix="/feedback", tags=["feedback"])
""",
    "app/routes/health.py": """from fastapi import APIRouter
router = APIRouter(tags=["health"])

@router.get("/health")
async def health_check():
    return {"status": "ok"}
""",
    "app/services/__init__.py": "",
    "app/services/openai_service.py": "",
    "app/services/resume_service.py": "",
    "app/services/question_service.py": "",
    "app/services/speech_service.py": "",
    "app/services/evaluation_service.py": "",
    "app/services/scoring_service.py": "",
    "app/services/feedback_service.py": "",
    "app/services/tts_service.py": "",
    "app/models/__init__.py": "",
    "app/models/user_model.py": "",
    "app/models/interview_model.py": "",
    "app/models/resume_model.py": "",
    "app/models/feedback_model.py": "",
    "app/schemas/__init__.py": "",
    "app/schemas/user_schema.py": "",
    "app/schemas/interview_schema.py": "",
    "app/schemas/resume_schema.py": "",
    "app/schemas/feedback_schema.py": "",
    "app/database/__init__.py": "",
    "app/database/db.py": "",
    "app/database/supabase.py": """from supabase import create_client, Client
from app.config import settings

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
""",
    "app/database/queries.py": "",
    "app/utils/__init__.py": "",
    "app/utils/pdf_parser.py": """from PyPDF2 import PdfReader

def extract_text_from_pdf(file_path: str) -> str:
    reader = PdfReader(file_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text()
    return text
""",
    "app/utils/text_cleaner.py": "",
    "app/utils/audio_utils.py": "",
    "app/utils/prompts.py": """INTERVIEW_PROMPT = \"\"\"
Generate interview questions based on the candidate's resume and job role.
\"\"\"
""",
    "app/utils/logger.py": """import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
""",
    "app/middleware/__init__.py": "",
    "app/middleware/auth_middleware.py": "",
    "app/middleware/error_handler.py": "",
    "app/constants/__init__.py": "",
    "app/constants/roles.py": "",
    "app/constants/settings.py": "",
    "datasets/frontend_questions.json": json.dumps([{"question": "What is React?"}], indent=2),
    "datasets/backend_questions.json": json.dumps([{"question": "What is FastAPI?"}], indent=2),
    "datasets/devops_questions.json": json.dumps([{"question": "What is Docker?"}], indent=2),
    "requirements.txt": """fastapi
uvicorn
openai
python-multipart
PyPDF2
gtts
supabase
python-dotenv
scikit-learn
""",
    ".env": """OPENAI_API_KEY=AIzaSyA4sOx3ZHFthSg_r-ND-2NucaL2gbDSjvU
SUPABASE_URL=https://wugdkfukfrzxsleqywey.supabase.co
SUPABASE_KEY=sb_publishable_AGm547oX5kXqgA-gTw7YUg_WGzLH_mt
""",
    "README.md": "# Backend\n",
    "run.py": """import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
""",
}

for path, content in files_with_content.items():
    full_path = os.path.join(base_dir, path)
    with open(full_path, "w") as f:
        f.write(content)
print("Backend structure created successfully!")
