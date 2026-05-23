from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import resume, feedback, health
from app.routes import sarvam

app = FastAPI(title="Career Assistance AI Backend")

cors_origins = settings.CORS_ORIGINS or ["http://localhost:3000", "http://127.0.0.1:3000"]
allow_credentials = cors_origins != ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(resume.router)
app.include_router(feedback.router)
app.include_router(sarvam.router)
from app.routes.interview import router as interview_router
app.include_router(interview_router, prefix="/interview", tags=["Interview"])
