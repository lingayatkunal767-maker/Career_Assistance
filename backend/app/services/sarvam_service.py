import os
import base64
import tempfile
import asyncio
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from app.config import settings

_sarvam_executor = ThreadPoolExecutor(max_workers=4)

try:
    from sarvamai import SarvamAI
    _sarvam_import_error = None
except ImportError as e:
    SarvamAI = None
    _sarvam_import_error = str(e)


@lru_cache(maxsize=1)
def _get_client():
    if SarvamAI is None:
        raise RuntimeError(f"sarvamai SDK not installed: {_sarvam_import_error}. Run: pip install sarvamai")

    api_key = getattr(settings, "SARVAM_API_KEY", None)
    if not api_key:
        raise RuntimeError("SARVAM_API_KEY is not set in .env")

    return SarvamAI(api_subscription_key=api_key)


def text_to_speech(
    text: str,
    speaker: str = "simran",
    pace: float = 1.0,
    language_code: str = "en-IN",
) -> bytes:
    """
    Convert text to speech using Sarvam bulbul:v3.
    Returns raw WAV audio bytes.
    """
    client = _get_client()

    response = client.text_to_speech.convert(
        text=text,
        target_language_code=language_code,
        speaker=speaker,
        pace=pace,
        speech_sample_rate=22050,
        enable_preprocessing=True,
        model="bulbul:v3",
    )

    # The SDK returns an object; audios is a list of base64 strings
    audios = getattr(response, "audios", None)
    if not audios:
        # Try dict-style access (older SDK versions)
        if isinstance(response, dict):
            audios = response.get("audios", [])

    if not audios:
        raise RuntimeError("Sarvam TTS returned no audio data")

    audio_b64 = audios[0]
    # Decode base64 → raw bytes (WAV)
    audio_bytes = base64.b64decode(audio_b64)
    return audio_bytes


def speech_to_text(audio_bytes: bytes, language_code: str = "en-IN", filename: str = "") -> str:
    """
    Transcribe audio bytes using Sarvam saaras:v3.
    Returns the transcript string.
    """
    client = _get_client()

    # Write audio to a temp file that matches the source extension
    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in {".wav", ".webm", ".mp3"}:
        ext = ".wav"

    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        with open(tmp_path, "rb") as f:
            response = client.speech_to_text.transcribe(
                file=f,
                model="saaras:v3",
                mode="transcribe",
                language_code=language_code,
            )

        # response.transcript or response["transcript"]
        transcript = getattr(response, "transcript", None)
        if transcript is None and isinstance(response, dict):
            transcript = response.get("transcript", "")

        return transcript or ""

    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass


# ---------------------------------------------------------------------------
# Async wrappers – run blocking SDK calls in a thread pool so they don't
# block FastAPI's event loop and cause the interview to "hang".
# ---------------------------------------------------------------------------

async def async_text_to_speech(
    text: str,
    speaker: str = "simran",
    pace: float = 1.0,
    language_code: str = "en-IN",
) -> bytes:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        _sarvam_executor,
        lambda: text_to_speech(text, speaker, pace, language_code),
    )


async def async_speech_to_text(
    audio_bytes: bytes,
    language_code: str = "en-IN",
    filename: str = "",
) -> str:
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(
        _sarvam_executor,
        lambda: speech_to_text(audio_bytes, language_code, filename),
    )
