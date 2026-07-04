from groq import Groq
from app.config import settings
import os

client = Groq(api_key=settings.GROQ_API_KEY)

def transcribe_audio(file_path: str) -> str:
    """Uses Groq Whisper API to transcribe an audio file to text."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Audio file not found: {file_path}")
        
    with open(file_path, "rb") as audio_file:
        transcription = client.audio.transcriptions.create(
            file=(file_path, audio_file.read()),
            model="whisper-large-v3-turbo"
        )

    return transcription.text
