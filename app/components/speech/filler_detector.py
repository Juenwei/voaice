"""
Conservative filler-sound check for voAIce.

Important:
Wav2Vec2 in the current project returns a flat phoneme sequence without
word boundaries or timestamps. Therefore this module ONLY detects a recording
that consists entirely of a small, known hesitation-like phoneme pattern.

It deliberately does NOT remove phonemes from mixed speech such as
"I ... um ... want apple", because doing that safely requires timing or
word-level transcription. This avoids deleting real phonemes from words.
"""

from __future__ import annotations

import re
from typing import Iterable


# Common standalone hesitation tokens represented as IPA / eSpeak-style phones.
# Keep this list conservative. Do not add common speech vowels blindly.
FILLER_PHONEMES = {
    "ə",       # schwa-like hesitation
    "ɜː",      # er-like hesitation
    "ɜ",       # er-like hesitation
    "ʌ",       # uh-like hesitation
    "ɑː",      # ah-like hesitation
    "ɑ",       # ah-like hesitation
    "ɔː",      # aw-like hesitation
    "ɔ",       # aw-like hesitation
    "m",       # mm / hmm component
    "h",       # breathy h component
}

# Explicitly supported short sequences.
# These are checked as a complete recording, not as subsequences inside speech.
FILLER_PATTERNS = {
    ("h", "m"),
    ("m", "m"),
    ("ə", "m"),
    ("ɜː", "m"),
    ("ʌ", "m"),
    ("ɑː", "m"),
    ("ɔː", "m"),
    ("ə", "ə"),
    ("ə", "ə", "ə"),
    ("ɑ", "ɑ"),
    ("ɑ", "ɑ", "ɑ"),
    ("ɔ", "ɔ"),
    ("ɔ", "ɔ", "ɔ"),
}


def _normalise(phone: str) -> str:
    """Normalise whitespace and common stress/length notation."""
    value = str(phone or "").strip().lower()
    value = re.sub(r"\s+", "", value)
    return value


def is_filler_only(
    actual_phonemes: Iterable[str] | None,
    expected_phonemes: Iterable[str] | None = None,
) -> bool:
    """
    Return True only when the entire detected phoneme sequence matches
    a conservative standalone filler pattern.

    If detected phonemes exactly match the expected pronunciation, it is
    treated as a valid attempt, not a filler.
    """
    actual = tuple(
        _normalise(phone)
        for phone in (actual_phonemes or [])
        if _normalise(phone)
    )

    expected = tuple(
        _normalise(phone)
        for phone in (expected_phonemes or [])
        if _normalise(phone)
    )

    if not actual:
        return False

    # Never reject an exact match to the expected pronunciation.
    if expected and actual == expected:
        return False

    return actual in FILLER_PATTERNS
