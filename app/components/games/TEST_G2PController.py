import sys
from pathlib import Path

# Add project root (voAIce_server) to sys.path if run directly as a script
sys.path.insert(0, str(Path(__file__).resolve().parents[3]))

import re
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select, String, SmallInteger, Boolean, DateTime, func, tuple_
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from espyak import G2P
from app.models.games.PhonemeModel import Phoneme

from app.database import get_db
from app.schemas.games import SentenceFormatResponse
from app.services.WordGeneratedService_Revamp import WordGeneratedServiceRevamp

# -------------------------------------------------------------------------
# 2. Pydantic Schemas
# -------------------------------------------------------------------------
class PhonemizeRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=100)

class PhonemeDetail(BaseModel):
    raw_token: str
    phoneme_value: str
    position: int
    is_vowel: bool
    db_id: Optional[int] = None

class PhonemizeResponse(BaseModel):
    word: str
    raw_ipa: str
    phonemes: List[PhonemeDetail]

# -------------------------------------------------------------------------
# 3. G2P Singleton & Phoneme Helper
# -------------------------------------------------------------------------
# Initialize G2P once to avoid loading dictionaries on every request
g2p_en = G2P("en-us")

# Complete list of canonical 20 vowel / diphthong tokens from your dataset (pure database form)
VOWEL_INVENTORY = {
    "i", "ɪ", "e", "ɛ", "æ", "ɑ", "ɒ", "ɔ", "ʊ", "u",
    "ʌ", "ə", "ɜ", "ɚ", "ɝ", "eɪ", "aɪ", "ɔɪ", "aʊ", "oʊ"
}

# 1. Multi-token compound splits: Unpack merged syllabic consonants & rhotic mergers into pure (sub_phoneme, is_vowel)
COMPOUND_SPLITS = {
    # Syllabic consonants -> Vowel /ə/ + Consonant
    "əl": [("ə", True), ("l", False)],
    "l̩":  [("ə", True), ("l", False)],
    "ən": [("ə", True), ("n", False)],
    "n̩":  [("ə", True), ("n", False)],
    "əm": [("ə", True), ("m", False)],
    "m̩":  [("ə", True), ("m", False)],
    # Rhotic mergers -> Pure Vowel + Consonant /ɹ/
    "ɛɹ":  [("ɛ", True), ("ɹ", False)],
    "ɛr":  [("ɛ", True), ("ɹ", False)],
    "ɔːɹ": [("ɔ", True), ("ɹ", False)],
    "ɔːr": [("ɔ", True), ("ɹ", False)],
    "ɔɹ":  [("ɔ", True), ("ɹ", False)],
    "ɔr":  [("ɔ", True), ("ɹ", False)],
    "ɑːɹ": [("ɑ", True), ("ɹ", False)],
    "ɑːr": [("ɑ", True), ("ɹ", False)],
    "ɑɹ":  [("ɑ", True), ("ɹ", False)],
    "ɑr":  [("ɑ", True), ("ɹ", False)],
    "ɚ":   [("ə", True), ("ɹ", False)],
    "ɝ":   [("ɝ", True), ("ɹ", False)],
    "ɪɹ":  [("ɪ", True), ("ɹ", False)],
    "ɪr":  [("ɪ", True), ("ɹ", False)],
    "ʊɹ":  [("ʊ", True), ("ɹ", False)],
    "ʊr":  [("ʊ", True), ("ɹ", False)],
}

# 2. Canonical single-token substitutions (Allophones -> Pure Standard Seed)
ALLOPHONE_MAP = {
    "ɐ": "ə",    # Near-open central vowel -> canonical schwa
    "ᵻ": "ɪ",    # Weak reduced vowel (e.g. 'directories', 'wanted') -> /ɪ/
    "ᵿ": "ʊ",    # Weak reduced vowel (e.g. 'beautiful') -> /ʊ/
    "r": "ɹ",    # ASCII r -> target seed turned r (U+0279 in DB)
    "ɻ": "ɹ",    # Retroflex approximant -> target seed turned r
    "ɾ": "t",    # Intervocalic flap/tap (e.g. 'water') -> /t/
    "ʔ": "t",    # Glottal stop -> /t/
    "ɫ": "l",    # Dark L -> canonical /l/
    "g": "ɡ",    # ASCII g -> target seed IPA script ɡ (U+0261 in DB)
    "ʧ": "tʃ",   # Affricate ligature -> split IPA
    "ʤ": "dʒ",   # Affricate ligature -> split IPA
    "ɜ": "ɝ",    # Nurse vowel without r-coloring -> canonical /ɝ/ (row 173)
}

def clean_and_unpack_tokens(raw_tokens: list[str]) -> list[tuple[str, str, bool]]:
    """
    Cleans stress markers, length marks (ː, :), backticks, and diacritics, and unpacks compounds.
    Returns list of (raw_token, pure_canonical_phoneme_value, is_vowel).
    """
    unpacked: list[tuple[str, str, bool]] = []
    for raw in raw_tokens:
        raw_clean = re.sub(r"[ˈˌ\.\/'`\"~͜͡\s]", "", raw).strip()
        if not raw_clean:
            continue

        # 1. Check if raw token is in compound splits (e.g., "ɔːɹ", "əl", "ɚ")
        if raw_clean in COMPOUND_SPLITS:
            for sub_val, sub_is_v in COMPOUND_SPLITS[raw_clean]:
                unpacked.append((raw, sub_val, sub_is_v))
            continue

        # 2. Strip length markers (ː, :) so long vowels normalize to pure common phonemes (uː -> u, iː -> i)
        pure_clean = re.sub(r"[ː:]", "", raw_clean).strip()
        if pure_clean in COMPOUND_SPLITS:
            for sub_val, sub_is_v in COMPOUND_SPLITS[pure_clean]:
                unpacked.append((raw, sub_val, sub_is_v))
            continue

        # 3. Canonical allophone mapping
        canonical = ALLOPHONE_MAP.get(pure_clean, pure_clean)
        is_v = canonical in VOWEL_INVENTORY
        unpacked.append((raw, canonical, is_v))

    return unpacked

def parse_word_phonemes(word: str) -> tuple[str, list[dict]]:
    """
    Phonemizes a word, de-clusters compounds, and assigns positional tags:
    - 0: Vowel
    - 1: Initial consonant (must start the word, idx == 0)
    - 3: Final consonant (must close the word, idx == last_idx)
    - 2: Medial consonant (all internal, intervocalic consonants)

    Pre-splits hyphenated words (e.g. compound words) before phonemizing
    so G2P doesn't fuse consonants across the hyphen boundary (e.g. ɡtʃ).
    """
    clean_word = word.strip().lower()

    # Split hyphenated parts so G2P doesn't fuse consonants across '-'
    parts = [p.strip() for p in clean_word.split("-") if p.strip()]
    if not parts:
        return "", []

    raw_tokens: list[str] = []
    raw_ipa_parts: list[str] = []
    for part in parts:
        part_ipa = g2p_en.phonemize(part, ipa=True, separator="_")
        raw_ipa_parts.append(part_ipa)
        raw_tokens.extend([t for t in part_ipa.split("_") if t.strip()])

    raw_ipa = "_".join(raw_ipa_parts)

    unpacked = clean_and_unpack_tokens(raw_tokens)
    if not unpacked:
        return raw_ipa, []

    n = len(unpacked)
    parsed_units = []
    for idx, (raw, val, is_v) in enumerate(unpacked):
        if is_v:
            pos = 0
        else:
            if idx == 0:
                pos = 1  # Initial consonant
            elif idx == n - 1:
                pos = 3  # Final consonant
            else:
                pos = 2  # Medial consonant
        parsed_units.append({
            "raw_token": raw,
            "phoneme_value": val,
            "position": pos,
            "is_vowel": is_v,
        })

    return raw_ipa, parsed_units

# -------------------------------------------------------------------------
# 4. FastAPI Application & Endpoint
# -------------------------------------------------------------------------
DbSessionDep = Annotated[Session, Depends(get_db)]


router = APIRouter(
    prefix="/api/phonemes",
        tags=["Mock Testing for Matching G2P phoenem with database Phonemes"], 
)

@router.post(
    "/g2p-resolve",
    response_model=PhonemizeResponse,
    status_code=status.HTTP_200_OK,

)
async def resolve_word_phonemes(
    payload: PhonemizeRequest,
    db: DbSessionDep
):
    raw_ipa, units = parse_word_phonemes(payload.word)

    if not units:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract valid phonemes for the supplied word."
        )

    # Prepare lookup tuples: (phoneme_value, phoneme_position, is_vowel)
    lookup_keys = [
        (u["phoneme_value"], u["position"], u["is_vowel"])
        for u in units
    ]

    # Batch query the database using tuple_ matching
    stmt = (
        select(Phoneme.id, Phoneme.phoneme_value, Phoneme.phoneme_position, Phoneme.is_vowel)
        .where(
            tuple_(Phoneme.phoneme_value, Phoneme.phoneme_position, Phoneme.is_vowel).in_(lookup_keys)
        )
    )
    result = db.execute(stmt)
    records = result.all()

    # Index rows in memory for O(1) lookup
    db_lookup = {
        (row.phoneme_value, row.phoneme_position, row.is_vowel): row.id
        for row in records
    }

    # Attach database IDs back to parsed tokens
    response_phonemes = []
    for u in units:
        key = (u["phoneme_value"], u["position"], u["is_vowel"])
        response_phonemes.append(
            PhonemeDetail(
                raw_token=u["raw_token"],
                phoneme_value=u["phoneme_value"],
                position=u["position"],
                is_vowel=u["is_vowel"],
                db_id=db_lookup.get(key)
            )
        )

    return PhonemizeResponse(
        word=payload.word,
        raw_ipa=raw_ipa,
        phonemes=response_phonemes
    )


@router.get(
    "/test-generate",
    response_model=List[SentenceFormatResponse],
    status_code=status.HTTP_200_OK,
    summary="Test generating words/sentences for child with revamp G2P matching",
)
def test_generate_words(
    game_id: int,
    category_id: int,
    child_id: int,
    db: DbSessionDep,
) -> List[SentenceFormatResponse]:
    """
    Connects to WordGeneratedServiceRevamp to test full generation flow
    (LLM word/sentence generation + revamped G2P phoneme decomposition & DB matching).
    """
    return WordGeneratedServiceRevamp.create_words_for_child(
        game_id=game_id,
        category_id=category_id,
        child_id=child_id,
        db=db,
    )
