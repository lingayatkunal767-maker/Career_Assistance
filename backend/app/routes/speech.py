from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.services.speech_service import transcribe_audio
from app.services.tts_service import generate_speech
import os
import shutil
import uuid

router = APIRouter(prefix="/speech", tags=["speech"])

AUDIO_DIR = "uploads/audio"
os.makedirs(AUDIO_DIR, exist_ok=True)

@router.post("/speech-to-text")
async def speech_to_text(file: UploadFile = File(...)):
    if not file.filename.endswith((".wav", ".mp3", ".m4a")):
        raise HTTPException(status_code=400, detail="Unsupported audio format")
        
    file_path = os.path.join(AUDIO_DIR, f"{uuid.uuid4()}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    text = await transcribe_audio(file_path)
    return {"text": text}

@router.post("/text-to-speech")
async def text_to_speech(text: str = Form(...)):
    audio_path = await generate_speech(text)
    return {"audio_url": f"/{audio_path}"}
