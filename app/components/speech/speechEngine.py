
import io
import os
import wave
from functools import lru_cache

from dotenv import load_dotenv
import numpy as np
import torch

from transformers import (
    Wav2Vec2FeatureExtractor,
    Wav2Vec2ForCTC,
    Wav2Vec2PhonemeCTCTokenizer,
)

load_dotenv()


# =========================================================
# SETTINGS
# =========================================================

MODEL_ID = "facebook/wav2vec2-lv-60-espeak-cv-ft"

SAMPLE_RATE = 16000

MIN_AUDIO_SECONDS = 0.30

WORD_MAX_SECONDS = 8.0

SENTENCE_MAX_SECONDS = 30.0


# =========================================================
# SPEECH ENGINE
# =========================================================

class SpeechEngine:

    def __init__(self):

        self.device = torch.device(
            "cuda" if torch.cuda.is_available() else "cpu"
        )

        print(f"Loading speech model: {MODEL_ID}")
        print(f"Using device: {self.device}")

        hf_token = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_HUB_TOKEN") or None

        self.tokenizer = Wav2Vec2PhonemeCTCTokenizer.from_pretrained(
            MODEL_ID,
            do_phonemize=False,
            token=hf_token,
        )

        self.feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(
            MODEL_ID,
            token=hf_token,
        )

        self.model = Wav2Vec2ForCTC.from_pretrained(
            MODEL_ID,
            token=hf_token,
        )

        self.model.to(self.device)
        self.model.eval()

        if self.tokenizer.pad_token_id is None:
            raise RuntimeError(
                "Model tokenizer has no CTC blank/pad token."
            )

        print("Speech model loaded successfully.")

    # =====================================================
    # AUDIO DECODING
    # =====================================================

    def decode_wav(
        self,
        audio_bytes: bytes,
        max_seconds: float = WORD_MAX_SECONDS,
    ) -> np.ndarray:
        """
        Convert uploaded PCM WAV audio into a mono,
        16 kHz float32 NumPy array.

        Supported input:
        - WAV format
        - PCM 8-bit, 16-bit or 32-bit
        - Mono or stereo

        The audio is processed in memory and is not saved.
        """

        if not audio_bytes:
            raise ValueError("Uploaded audio is empty.")

        try:

            with wave.open(io.BytesIO(audio_bytes), "rb") as wav:

                channels = wav.getnchannels()
                sample_width = wav.getsampwidth()
                sample_rate = wav.getframerate()
                frame_count = wav.getnframes()
                compression = wav.getcomptype()

                if compression != "NONE":
                    raise ValueError(
                        "Only uncompressed PCM WAV audio is supported."
                    )

                if channels not in (1, 2):
                    raise ValueError(
                        "Audio must have one or two channels."
                    )

                if sample_rate <= 0:
                    raise ValueError("Invalid audio sample rate.")

                duration = frame_count / sample_rate

                if duration < MIN_AUDIO_SECONDS:
                    raise ValueError(
                        "Recording is too short. Please record again."
                    )

                if duration > max_seconds:
                    raise ValueError(
                        f"Recording exceeds the maximum duration "
                        f"of {max_seconds} seconds."
                    )

                raw_audio = wav.readframes(frame_count)

        except (wave.Error, EOFError) as exc:
            raise ValueError(
                "Invalid WAV file. Please upload a valid PCM WAV recording."
            ) from exc

        # Convert PCM bytes to floating-point audio.
        if sample_width == 1:

            audio = (
                np.frombuffer(raw_audio, dtype=np.uint8)
                .astype(np.float32) - 128
            ) / 128.0

        elif sample_width == 2:

            audio = (
                np.frombuffer(raw_audio, dtype="<i2")
                .astype(np.float32) / 32768.0
            )

        elif sample_width == 4:

            audio = (
                np.frombuffer(raw_audio, dtype="<i4")
                .astype(np.float32) / 2147483648.0
            )

        else:
            raise ValueError(
                "Unsupported WAV sample width. "
                "Please use 8-bit, 16-bit or 32-bit PCM."
            )

        # Convert stereo to mono.
        if channels == 2:

            audio = audio.reshape(-1, 2).mean(axis=1)

        # Resample to 16 kHz if necessary.
        if sample_rate != SAMPLE_RATE:

            old_positions = np.arange(len(audio))

            new_length = round(
                len(audio) * SAMPLE_RATE / sample_rate
            )

            new_positions = np.linspace(
                0,
                len(audio) - 1,
                new_length,
            )

            audio = np.interp(
                new_positions,
                old_positions,
                audio,
            ).astype(np.float32)

        audio = audio.astype(np.float32)

        if not np.all(np.isfinite(audio)):
            raise ValueError("Audio contains invalid numerical values.")

        if len(audio) == 0:
            raise ValueError("No audio data was detected.")

        return audio

    # =====================================================
    # PHONEME DETECTION
    # =====================================================

    def detect_phonemes(self, audio: np.ndarray) -> list[str]:
        """
        Detect phonemes from the supplied audio using Wav2Vec2.
        """

        if audio is None or len(audio) == 0:
            return []

        inputs = self.feature_extractor(
            audio,
            sampling_rate=SAMPLE_RATE,
            return_tensors="pt",
            padding=True,
        )

        input_values = inputs.input_values.to(self.device)

        with torch.inference_mode():

            logits = self.model(input_values).logits

        predicted_ids = torch.argmax(logits, dim=-1)

        decoded = self.tokenizer.batch_decode(
            predicted_ids,
            group_tokens=True,
        )[0]

        return [
            phone
            for phone in decoded.strip().split()
            if phone
        ]


# =========================================================
# SINGLETON: LOAD MODEL ONLY ONCE
# =========================================================

@lru_cache(maxsize=1)
def get_speech_engine() -> SpeechEngine:
    """
    Reuse one model instance across API requests.
    """

    return SpeechEngine()
