from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import resume, interview, speech, feedback, health, auth
from app.config import settings

app = FastAPI(title="Career Assistance AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(resume.router)
app.include_router(interview.router)
app.include_router(speech.router)
app.include_router(feedback.router)
