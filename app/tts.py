
import os
import re
import base64
import hashlib
import threading
from pathlib import Path

import pyphen
from dotenv import load_dotenv
from google import genai


# =========================================================
# SETTINGS
# =========================================================

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent

# .env is in the voaice-server root folder
load_dotenv(PROJECT_DIR / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY was not found. "
        "Please check your voaice-server/.env file."
    )

TTS_MODEL = "gemini-3.8-flash-lite-tts"
VOICE = "Kore"

client = genai.Client(api_key=API_KEY)

CACHE_DIR = PROJECT_DIR / "audio_cache"
CACHE_DIR.mkdir(exist_ok=True)

syllable_dictionary = pyphen.Pyphen(lang="en_US")

generation_lock = threading.Lock()


# =========================================================
# SPEED SETTINGS
# =========================================================

SPEEDS = {
    "1": (
        "Slow",
        "Speak slowly, with clear pauses."
    ),
    "2": (
        "Medium",
        "Speak at a natural, moderate pace."
    ),
    "3": (
        "Fast",
        "Speak naturally and briskly, but slightly slower "
        "than normal conversation. Keep every sound clear."
    )
}


# =========================================================
# SYLLABLE BREAKDOWN
# =========================================================

def get_syllables(word: str) -> list[str]:

    word = word.lower().strip()

    if not word:
        return []

    try:
        parts = syllable_dictionary.inserted(word).split("-")

        if "".join(parts) != word:
            return [word]

        return parts

    except Exception:
        return [word]


# =========================================================
# AUDIO CACHE
# =========================================================

def get_audio_filename(text: str, style: str) -> Path:

    cache_key = text + style + TTS_MODEL + VOICE

    audio_id = hashlib.sha256(
        cache_key.encode("utf-8")
    ).hexdigest()

    return CACHE_DIR / (audio_id + ".wav")


# =========================================================
# GENERATE GEMINI AUDIO
# =========================================================

def generate_audio(text: str, style: str) -> bytes:

    interaction = client.interactions.create(
        model=TTS_MODEL,
        input=[
            {
                "type": "user_input",
                "content": [
                    {
                        "type": "text",
                        "text": text,
                        "annotations": [
                            {
                                "type": "speech_metadata",
                                "style": style
                            }
                        ]
                    }
                ]
            }
        ],
        response_format={
            "type": "audio"
        },
        generation_config={
            "speech_config": [
                {
                    "voice": VOICE
                }
            ]
        }
    )

    audio = interaction.output_audio

    if audio is None or not audio.data:
        raise RuntimeError("Gemini did not return any audio.")

    return base64.b64decode(audio.data)


# =========================================================
# GET CACHED AUDIO OR GENERATE NEW AUDIO
# =========================================================

def get_or_generate_audio(text: str, style: str) -> bytes:

    filename = get_audio_filename(text, style)

    if filename.exists():
        return filename.read_bytes()

    with generation_lock:

        if filename.exists():
            return filename.read_bytes()

        audio_bytes = generate_audio(text, style)

        filename.write_bytes(audio_bytes)

        return audio_bytes


# =========================================================
# CREATE SPEECH
# =========================================================

def create_speech(
    word: str,
    mode: str = "normal",
    speed: str = "2"
) -> tuple[bytes, list[str]]:

    word = word.strip()

    if not re.fullmatch(r"[a-zA-Z]+", word):
        raise ValueError("Please enter one English word using letters only.")

    if speed not in SPEEDS:
        raise ValueError("Speed must be 1, 2, or 3.")

    if mode not in ("normal", "syllable"):
        raise ValueError("Mode must be normal or syllable.")

    speed_name, pace = SPEEDS[speed]

    syllables = get_syllables(word)

    if mode == "normal":

        text = word

        style = (
            "You are a friendly English teacher helping a child "
            "learn pronunciation. Say the word clearly and "
            "naturally. Do not spell it out or add extra words. "
            + pace
        )

    else:

        chunks = "... ".join(syllables)
        text = chunks + "... " + word

        style = (
            "You are a patient English phonics teacher helping "
            "a young child learn to read. Pronounce each chunk "
            "as a natural spoken syllable, not as a letter name. "
            "Pause clearly between the syllables. After the "
            "syllables, pronounce the complete word naturally. "
            "Do not say instructions or extra words. "
            + pace
        )

    print(
        f"Generating speech: {word}, "
        f"Mode: {mode}, Speed: {speed_name}"
    )

    audio_bytes = get_or_generate_audio(text, style)

    return audio_bytes, syllables
