import os
import re
from typing import Any, List, Optional
from dotenv import load_dotenv
import pyphen
from espyak import G2P
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from fastapi import HTTPException, status
from google import genai
from google.genai import types
from sqlalchemy import select, tuple_
from sqlalchemy.orm import Session

from app.models.RefCategoryModel import RefCategory
from app.models.RefGameModel import RefGame
from app.models.games.PhonemeModel import Phoneme
from app.schemas.games import SentenceFormatResponse
from app.services.GameHistoryService import GameHistoryService
from app.services.ImageStorageService import get_image_storage_service
from app.schemas.games.SentenceJsonSchema import SentenceWordResponse, SentencePhonemeResponse

load_dotenv()

# =========================================================================
# 1. G2P Singleton, Dictionaries, and Parsing Helpers (from TEST_G2PController)
# =========================================================================

g2p_en = G2P("en-us")
dic = pyphen.Pyphen(lang="en_US")

# Complete list of canonical 20 vowel / diphthong tokens (pure database form)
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
    "iə":  [("i", True), ("ə", True)],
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


def parse_word_phonemes(word: str) -> tuple[str, list[dict[str, Any]]]:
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
    parsed_units: list[dict[str, Any]] = []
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


def get_llm():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY was not found. Please check your voaice-server/.env file.")
    return ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        api_key=api_key,
    )


# =========================================================================
# 2. Service Class Implementation
# =========================================================================

class WordGeneratedService:

    @staticmethod
    def _normalize_image_name(value: str) -> str:
        return re.sub(r"[^a-z0-9]", "", value.lower())

    @classmethod
    def find_sentence_image(cls, clean_sentence: str) -> str:
        """Find or generate an image whose filename matches the sentence."""
        storage = get_image_storage_service()
        normalized_sentence = cls._normalize_image_name(clean_sentence)

        for image_key in storage.list_images(prefix="images"):
            image_name = os.path.splitext(os.path.basename(image_key))[0]
            normalized_image_name = cls._normalize_image_name(image_name)
            if normalized_image_name == normalized_sentence:
                return storage.get_public_url(image_key)

        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY was not found. Please check your voaice-server/.env file.")

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-2.5-flash-image",
            contents=(
                "Create one clear, colorful, cute and child-friendly illustration for 4-6 year olds depicting this sentence: "
                f'"{clean_sentence}". Do not include any text, letters, labels, or watermark.'
            ),
            config=types.GenerateContentConfig(response_modalities=["IMAGE"]),
        )

        for candidate in response.candidates or []:
            if candidate.content is None:
                continue
            for part in candidate.content.parts or []:
                image_data = part.inline_data
                if image_data is None or not isinstance(image_data.data, bytes):
                    continue
                mime_type = image_data.mime_type or "image/png"
                extension = {
                    "image/jpeg": ".jpg",
                    "image/webp": ".webp",
                }.get(mime_type, ".png")
                file_path = f"images/{normalized_sentence}{extension}"
                return storage.upload_image(image_data.data, file_path, content_type=mime_type)

        raise RuntimeError(f"Gemini returned no image for sentence: {clean_sentence}")

    @classmethod
    def check_phoneme_mapping(cls, db: Session) -> dict[tuple[str, int, bool], int]:
        """Loads all canonical phonemes into an in-memory map: (phoneme_value, position, is_vowel) -> phoneme_id."""
        records = db.execute(
            select(Phoneme.id, Phoneme.phoneme_value, Phoneme.phoneme_position, Phoneme.is_vowel)
        ).all()
        return {
            (row.phoneme_value, row.phoneme_position, row.is_vowel): row.id
            for row in records
        }

    @classmethod
    def format_sentence_item(
        cls,
        sentence_text: str,
        db: Session,
        phoneme_lookup: dict[tuple[str, int, bool], int] | None = None,
    ) -> SentenceFormatResponse:
        """
        Parses a single word or sentence into a SentenceFormatResponse,
        using syllable hyphenation and revamped G2P compound/allophone splitting,
        validating every phoneme against the database.
        Raises HTTPException(400) if any phoneme is missing from the database.
        """
        clean_sentence = sentence_text.strip().strip('"').strip("'")
        if not clean_sentence:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Sentence or word cannot be empty.",
            )

        lookup = phoneme_lookup if phoneme_lookup is not None else cls.check_phoneme_mapping(db)

        words_in_sentence = clean_sentence.split()
        word_details_list: list[SentenceWordResponse] = []

        for raw_word in words_in_sentence:
            # Strip outer punctuation while preserving internal hyphens for compound words
            clean_w = re.sub(r"[^a-zA-Z-]", "", raw_word).strip("-")
            if not clean_w:
                continue

            # Syllables (handle compound hyphenated words cleanly)
            syllable_parts: list[str] = []
            for part in clean_w.split("-"):
                inserted = dic.inserted(part)
                if inserted:
                    syllable_parts.extend([s.strip() for s in inserted.split("-") if s.strip()])
                else:
                    syllable_parts.append(part)
            syllables = syllable_parts if syllable_parts else [clean_w]

            # G2P Phonemes
            raw_ipa, units = parse_word_phonemes(clean_w)
            if not units:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Could not extract valid phonemes for word '{clean_w}' in '{clean_sentence}'.",
                )

            phoneme_responses: list[SentencePhonemeResponse] = []
            for seq_idx, u in enumerate(units):
                key = (u["phoneme_value"], u["position"], u["is_vowel"])
                db_id = lookup.get(key)

                if db_id is None:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=(
                            f"Phoneme '{u['phoneme_value']}' at position {u['position']} "
                            f"(is_vowel={u['is_vowel']}) for word '{clean_w}' not found in 'phonemes' table."
                        ),
                    )

                phoneme_responses.append(
                    SentencePhonemeResponse(
                        phoneme_seq_order=seq_idx + 1,
                        phoneme_value=u["phoneme_value"],
                        phoneme_position=u["position"],
                        is_vowel=u["is_vowel"],
                    )
                )

            word_details_list.append(
                SentenceWordResponse(
                    word=clean_w,
                    syllabus=syllables,
                    phonemes=phoneme_responses,
                )
            )

        return SentenceFormatResponse(
            sentence=clean_sentence,
            # img_url="https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80", # type: ignore
            img_url=cls.find_sentence_image(clean_sentence),
            words=word_details_list,
        )

    @classmethod
    def create_words_for_child(
        cls,
        game_id: int,
        category_id: int,
        child_id: int,
        db: Session,
    ) -> list[SentenceFormatResponse]:
        """
        Generates 10 words or sentences for a child using Gemini LLM,
        then converts them into SentenceFormatResponse using revamped G2P phoneme parsing.
        """
        selected_game = db.scalar(
            select(RefGame).where(RefGame.id == game_id)
        )
        if selected_game is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Game {game_id} was not found",
            )

        selected_category = db.scalar(
            select(RefCategory).where(RefCategory.id == category_id)
        )
        if selected_category is None or not selected_category.name:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Category {category_id} was not found",
            )

        game_name = selected_game.name.strip().lower()
        category_name = selected_category.name.strip()
        if game_name not in {"flashcard", "reading"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported game: {selected_game.name}",
            )
        
        # Get latest 3 games of same history if any.
        game_history = GameHistoryService.get_latest_games(
            child_id=child_id,
            category_id=category_id,
            game_id=game_id,
            db=db
        )
        completed_words = game_history["completed_words"]
        avg_attempts = game_history["avg_attempts"]
        avg_substitution = game_history["avg_substitution"]
        avg_omission = game_history["avg_omission"]
        avg_distortion = game_history["avg_distortion"]
        avg_addition = game_history["avg_addition"]
        avg_syllable = game_history["avg_syllable"]

        # generate_type = "words" if game_name == "flashcard" else "sentences"
        prompt_list = {
            "flashcard": """
                Generate 5 words in an array with comma-separated.
                Rules:
                    Generate approriate words that usually used or see in daily life.
                    Avoid using the complicated words unless all usual words are used.
            """,
            "reading": """
                Generate exactly 2 grammatically correct, meaningful sentences as a comma-separated array..
                Rules:
                    Use singular nouns only for subjects and objects. Avoid plural forms.
                    Avoid repeating words from the same category.
                    No punctuation marks and special characters.
                    Keep the sentence structure consistent across all 10 sentences.
                    Use only one of these structures per generation:
                        1- Subject + Verb / Adjective (e.g. "I jump", "The dog is big.")
                        2- Subject + Verb + Object (e.g. "He eats rice.")
                        3- This + Noun (e.g. "This is a book.")
                        4- Subject + Action Verb + Object (e.g. "He kicks a ball.")
            """
        }
        prompt_content = prompt_list.get(game_name, "Unknown game type detected.");

        # Generate words/sentences via Gemini LLM
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                """
                    You are a helpful speech therapist assistant for kids 4 to 6 years old.
                    Generate that related to {category} according to this child performance.
                    {prompt_content}
                    No additional explanation needed. Don't repeat these words: {completed_words}
                    Avoid complex vocabulary, long sentences or words, and complicated grammar.
                """
            ),
            (
                "human",
                "{input}"
            ),
        ])

        chain = prompt | get_llm() | StrOutputParser()

        # ai_msg = "girrafe, elephant"

        ai_msg = chain.invoke({
            "prompt_content": prompt_content,
            "category": category_name,
            "completed_words": completed_words,
            "input": f"""
                    Based on latest 3 exercises,
                    1- Average attempts for each words: {avg_attempts}
                    2- Average substitution: {avg_substitution}%
                    3- Average omission: {avg_omission}%
                    4- Average distortion: {avg_distortion}%
                    5- Average addition: {avg_addition}%
                    6- Syllable exercise: {avg_syllable} syllable
            """,
        })

        # Preload phoneme lookup map once for all generated words
        phoneme_lookup = cls.check_phoneme_mapping(db)

        # Clean and parse items from comma-separated AI response
        raw_items = [
            item.strip().strip('"').strip("'")
            for item in ai_msg.split(",")
            if item.strip()
        ]

        result: list[SentenceFormatResponse] = []
        for raw_item in raw_items:
            # Skip empty or bracket strings
            cleaned = re.sub(r"[\[\]]", "", raw_item).strip()
            if not cleaned:
                continue
            formatted = cls.format_sentence_item(
                sentence_text=cleaned,
                db=db,
                phoneme_lookup=phoneme_lookup,
            )
            result.append(formatted)

        return result
