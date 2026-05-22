from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from pydantic import BaseModel
from typing import Optional
from app.services.sarvam_service import async_text_to_speech, async_speech_to_text

router = APIRouter(prefix="/sarvam", tags=["sarvam"])


class TTSRequest(BaseModel):
    text: str
    speaker: Optional[str] = "simran"
    pace: Optional[float] = 1.0
    language_code: Optional[str] = "en-IN"


@router.post("/tts")
async def tts_endpoint(body: TTSRequest):
    """
    Convert text to speech using Sarvam bulbul:v3.
    Returns WAV audio as base64 JSON so the browser can play it directly.
    """
    try:
        audio_bytes = await async_text_to_speech(
            text=body.text,
            speaker=body.speaker,
            pace=body.pace,
            language_code=body.language_code,
        )
        import base64
        audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")
        return {"audio_base64": audio_b64, "format": "wav", "sample_rate": 22050}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/tts/stream")
async def tts_stream_endpoint(body: TTSRequest):
    """
    Returns raw WAV bytes directly (for audio element src via blob URL).
    """
    try:
        audio_bytes = await async_text_to_speech(
            text=body.text,
            speaker=body.speaker,
            pace=body.pace,
            language_code=body.language_code,
        )
        return Response(
            content=audio_bytes,
            media_type="audio/wav",
            headers={"Content-Disposition": "inline; filename=speech.wav"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/stt")
async def stt_endpoint(
    audio: UploadFile = File(...),
    language_code: str = Form(default="en-IN"),
):
    """
    Transcribe uploaded audio file using Sarvam saaras:v3.
    Accepts WAV/WebM/MP3 audio. Returns transcript text.
    """
    try:
        audio_bytes = await audio.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty audio file")

        transcript = await async_speech_to_text(
            audio_bytes, language_code=language_code, filename=audio.filename or ""
        )
        return {"transcript": transcript, "language_code": language_code}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
