import whisper
import os

_model = None

def get_whisper_model():
    global _model
    if _model is None:
        # Load the base model. This downloads the model on first run.
        # Ensure you have ffmpeg installed locally on your system.
        print("Loading Whisper model...")
        _model = whisper.load_model("base")
        print("Whisper model loaded!")
    return _model

def transcribe_audio(file_path: str) -> str:
    """Uses Whisper to transcribe an audio file to text."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Audio file not found: {file_path}")
        
    model = get_whisper_model()
    result = model.transcribe(file_path)
    return result["text"]
