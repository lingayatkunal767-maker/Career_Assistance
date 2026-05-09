from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import resume, interview, feedback, health
from app.routes import sarvam
from app.config import settings

app = FastAPI(title="Career Assistance AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(resume.router)
app.include_router(interview.router)
app.include_router(feedback.router)
app.include_router(sarvam.router)
