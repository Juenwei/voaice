import os
import re
import json
import base64
import hashlib
import threading
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path
from typing import Any

import pyphen
from dotenv import load_dotenv
from google import genai
from google.genai import types
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.games.GameModel import Game, GameProgress
from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme
from app.schemas.games.QuestionParserSchema import ExtractedLevelItem
from app.services.storage.BaseStorageService import BaseStorageService
from app.services.storage.S3StorageService import get_storage_service


# =========================================================
# SETTINGS
# =========================================================

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent.parent

# .env is in the voAIce_server root folder
load_dotenv(PROJECT_DIR / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

TTS_MODEL = "gemini-3.8-flash-tts"
VOICE = "Kore"

client = (
    genai.Client(
        api_key=API_KEY,
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=60_000,
        ),  # 60,000 ms = 60 seconds
    )
    if API_KEY
    else None
)

syllable_dictionary = pyphen.Pyphen(lang="en_US")


# =========================================================
# TTS ENUMS & SPEED SETTINGS
# =========================================================

class TTSMode(StrEnum):
    NORMAL = "normal"
    SYLLABLE = "syllable"


class TTSSpeed(StrEnum):
    SLOW = "slow"
    NORMAL = "normal"


SPEEDS: dict[str, tuple[str, str]] = {
    TTSSpeed.SLOW: (
        "Slow",
        "Speak slowly, with clear pauses."
    ),
    TTSSpeed.NORMAL: (
        "Normal",
        "Speak at a natural, moderate pace."
    ),
}


def _coerce_mode(mode: TTSMode | str) -> TTSMode:
    if isinstance(mode, TTSMode):
        return mode
    try:
        return TTSMode(str(mode).lower().strip())
    except ValueError:
        valid_modes = [m.value for m in TTSMode]
        raise ValueError(f"Invalid mode '{mode}'. Mode must be one of: {valid_modes}")


def _coerce_speed(speed: TTSSpeed | str) -> TTSSpeed:
    if isinstance(speed, TTSSpeed):
        return speed
    val = str(speed).strip().lower()
    if val in ("1", "slow"):
        return TTSSpeed.SLOW
    if val in ("2", "normal", "medium"):
        return TTSSpeed.NORMAL
    try:
        return TTSSpeed(val)
    except ValueError:
        valid_speeds = [s.value for s in TTSSpeed]
        raise ValueError(f"Invalid speed '{speed}'. Speed must be one of: {valid_speeds}")


# =========================================================
# SYLLABLE BREAKDOWN
# =========================================================

def get_syllables(word: str) -> list[str]:
    clean = re.sub(r"[^a-zA-Z]", "", word).lower().strip()
    if not clean:
        return []

    try:
        parts = syllable_dictionary.inserted(clean).split("-")
        if "".join(parts) != clean:
            return [clean]
        return parts
    except Exception:
        return [clean]


def parse_syllabus_field(raw_syllabus: Any, fallback_word: str) -> list[str]:
    """Parse syllabus from DB string ('[\"Ap\", \"ple\"]') or list into list[str]."""
    if isinstance(raw_syllabus, list) and raw_syllabus:
        return [str(s).strip() for s in raw_syllabus if str(s).strip()]
    if isinstance(raw_syllabus, str):
        trimmed = raw_syllabus.strip()
        if trimmed.startswith("[") and trimmed.endswith("]"):
            try:
                parsed = json.loads(trimmed)
                if isinstance(parsed, list) and parsed:
                    return [str(s).strip() for s in parsed if str(s).strip()]
            except Exception:
                pass
    return get_syllables(fallback_word)


# =========================================================
# S3 CLOUD STORAGE KEYS
# =========================================================

def get_sentence_s3_key(
    sentence: str,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
) -> str:
    speed_enum = _coerce_speed(speed)
    normalized = f"{sentence.strip().lower()}_{speed_enum.value}"
    s_hash = hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:16]
    return f"audio/sentences/{s_hash}.wav"


def get_word_s3_key(
    word: str,
    mode: TTSMode | str = TTSMode.NORMAL,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    syllable: str | None = None,
    syllable_index: int | None = None,
) -> str:
    mode_enum = _coerce_mode(mode)
    speed_enum = _coerce_speed(speed)
    clean_word = re.sub(r"[^a-zA-Z]", "", word).lower().strip()
    if not clean_word:
        clean_word = hashlib.sha256(word.encode("utf-8")).hexdigest()[:8]
    suffix = f"_{speed_enum.value}" if speed_enum != TTSSpeed.NORMAL else ""

    if mode_enum == TTSMode.NORMAL:
        return f"audio/words/normal/{clean_word}{suffix}.wav"

    if syllable is not None:
        clean_syl = re.sub(r"[^a-zA-Z]", "", syllable).lower().strip()
        if not clean_syl:
            clean_syl = hashlib.sha256(syllable.encode("utf-8")).hexdigest()[:6]
        idx_part = f"_{syllable_index}" if syllable_index is not None else ""
        return f"audio/words/syllables/{clean_word}{idx_part}_{clean_syl}{suffix}.wav"

    return f"audio/words/syllables/{clean_word}{suffix}.wav"


# =========================================================
# GENERATE GEMINI AUDIO
# =========================================================

def generate_audio(text: str, style: str) -> bytes:
    if not client:
        raise ValueError("GEMINI_API_KEY was not found. Please set it in voAIce_server/.env")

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
# CREATE SPEECH (WORD, SYLLABLE, & SENTENCE)
# =========================================================

def create_speech(
    word: str,
    mode: TTSMode | str = TTSMode.NORMAL,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    syllables_override: list[str] | None = None,
    target_syllable: str | None = None,
) -> tuple[bytes, list[str]]:
    clean_word = re.sub(r"[^a-zA-Z]", "", word.strip())

    if not clean_word:
        raise ValueError(f"Please provide a valid English word containing letters: '{word}'")

    mode_enum = _coerce_mode(mode)
    speed_enum = _coerce_speed(speed)
    speed_name, pace = SPEEDS[speed_enum]

    syllables = (
        [s for s in syllables_override if s]
        if syllables_override
        else get_syllables(clean_word)
    )

    if mode_enum == TTSMode.NORMAL:
        text = clean_word
        style = (
            "You are a friendly English teacher helping a child "
            "learn pronunciation. Say the word clearly and "
            "naturally. Do not spell it out or add extra words. "
            + pace
        )
    else:
        if target_syllable is not None:
            clean_syl = re.sub(r"[^a-zA-Z]", "", target_syllable.strip())
            text = clean_syl or target_syllable.strip()
        else:
            text = "... ".join(syllables)

        style = (
            "You are a patient English phonics teacher helping a young child learn to read. "
            f"The target word is '{clean_word}' (syllables: {'-'.join(syllables)}). "
            f"Pronounce only the given syllable sound '{text}', behaving naturally as that syllable "
            f"sounds when spoken as a constituent part of the whole word '{clean_word}'. "
            "Do not pronounce the letters as individual letter names (do not spell out letters). "
            "Do not pronounce the complete word, and do not say any extra words or instructions. "
            + pace
        )

    print(f"Generating speech: {text} (word: {clean_word}), Mode: {mode_enum.value}, Speed: {speed_name}")
    audio_bytes = generate_audio(text, style)
    return audio_bytes, syllables


def create_sentence_speech(
    sentence: str,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
) -> bytes:
    clean_sentence = sentence.strip()
    if not clean_sentence:
        raise ValueError("Sentence cannot be empty.")

    speed_enum = _coerce_speed(speed)
    speed_name, pace = SPEEDS[speed_enum]
    style = (
        "You are a warm, friendly English speech therapist helping a child "
        "practice speaking. Read the sentence clearly, naturally, and "
        "expressively. Do not add extra words or instructions. "
        + pace
    )

    print(f"Generating sentence speech: '{clean_sentence}', Speed: {speed_name}")
    return generate_audio(clean_sentence, style)


# =========================================================
# S3 CLOUD RESOLUTION & UPLOAD HELPERS
# =========================================================

def get_or_upload_sentence_audio(
    sentence: str,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    storage: BaseStorageService | None = None,
) -> str:
    """Checks S3 for sentence audio; generates via Gemini TTS and uploads if missing."""
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)
    s3_key = get_sentence_s3_key(sentence, speed_enum)

    if storage_svc.file_exists(s3_key):
        return storage_svc.get_public_url(s3_key)

    audio_bytes = create_sentence_speech(sentence=sentence, speed=speed_enum)
    return storage_svc.upload_audio(audio_bytes, s3_key)


def get_or_upload_syllables_audio(
    word: str,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    syllables_override: list[str] | None = None,
    storage: BaseStorageService | None = None,
) -> tuple[list[str], list[str]]:
    """
    Checks S3 for each individual syllable of `word` according to `syllabus` order;
    generates and uploads if missing, returning a list of S3 URLs at the exact same index as `syllables`.
    """
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)
    clean_word = re.sub(r"[^a-zA-Z]", "", word.strip())
    if not clean_word:
        raise ValueError(f"Word '{word}' contains no valid alphabetic characters.")

    syllables = (
        [s for s in syllables_override if s]
        if syllables_override
        else get_syllables(clean_word)
    )

    syllable_urls: list[str] = []
    for idx, syl in enumerate(syllables):
        s3_key = get_word_s3_key(
            clean_word,
            mode=TTSMode.SYLLABLE,
            speed=speed_enum,
            syllable=syl,
            syllable_index=idx,
        )
        if storage_svc.file_exists(s3_key):
            syllable_urls.append(storage_svc.get_public_url(s3_key))
            continue

        audio_bytes, _ = create_speech(
            word=clean_word,
            mode=TTSMode.SYLLABLE,
            speed=speed_enum,
            syllables_override=syllables,
            target_syllable=syl,
        )
        s3_url = storage_svc.upload_audio(audio_bytes, s3_key)
        syllable_urls.append(s3_url)

    return syllable_urls, syllables


def get_or_upload_word_audio(
    word: str,
    mode: TTSMode | str = TTSMode.NORMAL,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    syllables_override: list[str] | None = None,
    storage: BaseStorageService | None = None,
) -> tuple[str | list[str], list[str]]:
    """Checks S3 for word audio (normal str URL or syllable list[str] URLs); generates and uploads if missing."""
    storage_svc = storage or get_storage_service()
    mode_enum = _coerce_mode(mode)
    speed_enum = _coerce_speed(speed)
    clean_word = re.sub(r"[^a-zA-Z]", "", word.strip())
    if not clean_word:
        raise ValueError(f"Word '{word}' contains no valid alphabetic characters.")

    if mode_enum == TTSMode.SYLLABLE:
        return get_or_upload_syllables_audio(
            word=clean_word,
            speed=speed_enum,
            syllables_override=syllables_override,
            storage=storage_svc,
        )

    syllables = (
        [s for s in syllables_override if s]
        if syllables_override
        else get_syllables(clean_word)
    )
    s3_key = get_word_s3_key(clean_word, mode=TTSMode.NORMAL, speed=speed_enum)

    if storage_svc.file_exists(s3_key):
        return storage_svc.get_public_url(s3_key), syllables

    audio_bytes, syllables = create_speech(
        word=clean_word,
        mode=TTSMode.NORMAL,
        speed=speed_enum,
        syllables_override=syllables,
    )
    s3_url = storage_svc.upload_audio(audio_bytes, s3_key)
    return s3_url, syllables


# =========================================================
# IN-MEMORY AUDIO RESOLUTION FOR GAME INITIALIZATION
# =========================================================

@dataclass
class ResolvedWordAudio:
    word: str
    syllables: list[str]
    audio_url: str | None
    syllable_audio_url: list[str] | None


@dataclass
class ResolvedLevelAudio:
    sentence_audio_url: str | None
    words: list[ResolvedWordAudio]


def resolve_existing_level_items_audio(
    levels: list[ExtractedLevelItem],
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    storage: BaseStorageService | None = None,
) -> list[ResolvedLevelAudio]:
    """
    Constructs Cloud Storage file names for all 3 tiers of audio (Sentence, Word Normal, Word Syllables)
    and checks if they already exist in Cloud Storage WITHOUT calling Gemini LLM TTS.
    - If a file exists in Cloud Storage, populates its URL.
    - Otherwise leaves the URL as None so it can be generated on demand when the level loads.
    """
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)
    resolved_levels: list[ResolvedLevelAudio] = []

    for level in levels:
        # 1. Sentence audio URL (only for multi-word levels)
        sentence_url: str | None = None
        if len(level.words) > 1:
            sentence_text = (level.sentence or "").strip()
            if sentence_text:
                s3_key = get_sentence_s3_key(sentence_text, speed_enum)
                if storage_svc.file_exists(s3_key):
                    sentence_url = storage_svc.get_public_url(s3_key)

        # 2. Word & Syllable audio URLs
        resolved_words: list[ResolvedWordAudio] = []
        for word_item in level.words:
            clean_word = re.sub(r"[^a-zA-Z]", "", word_item.word.strip())
            syllables_list = parse_syllabus_field(word_item.syllabus, word_item.word)

            normal_url: str | None = None
            syllable_urls: list[str] | None = None

            if clean_word:
                normal_key = get_word_s3_key(clean_word, mode=TTSMode.NORMAL, speed=speed_enum)
                if storage_svc.file_exists(normal_key):
                    normal_url = storage_svc.get_public_url(normal_key)

                if syllables_list:
                    found_syl_urls: list[str] = []
                    all_syllables_exist = True
                    for idx, syl in enumerate(syllables_list):
                        syl_key = get_word_s3_key(
                            clean_word,
                            mode=TTSMode.SYLLABLE,
                            speed=speed_enum,
                            syllable=syl,
                            syllable_index=idx,
                        )
                        if storage_svc.file_exists(syl_key):
                            found_syl_urls.append(storage_svc.get_public_url(syl_key))
                        else:
                            all_syllables_exist = False
                            break

                    if all_syllables_exist and len(found_syl_urls) == len(syllables_list):
                        syllable_urls = found_syl_urls

            resolved_words.append(
                ResolvedWordAudio(
                    word=word_item.word,
                    syllables=syllables_list,
                    audio_url=normal_url,
                    syllable_audio_url=syllable_urls,
                )
            )

        resolved_levels.append(
            ResolvedLevelAudio(
                sentence_audio_url=sentence_url,
                words=resolved_words,
            )
        )

    return resolved_levels


def generate_and_store_content_audio(
    game_content_id: int,
    db: Session,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    storage: BaseStorageService | None = None,
) -> GameContent:
    """
    On-demand per-level TTS generator:
    Loads a single `GameContent` row by `game_content_id`, generates any missing audio
    (sentence_audio_url when len(words) > 1, word.audio_url, word.syllable_audio_url)
    via Gemini LLM TTS, uploads to Cloud Storage, updates the DB columns, and returns the updated `GameContent`.
    """
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)

    stmt = (
        select(GameContent)
        .options(
            selectinload(GameContent.words)
            .selectinload(ContentsWord.phoneme_links)
            .joinedload(ContentWordPhoneme.phoneme)
        )
        .where(GameContent.id == game_content_id)
    )
    content = db.scalar(stmt)
    if not content:
        raise ValueError(f"GameContent with id={game_content_id} was not found.")

    ordered_words = sorted(content.words, key=lambda w: w.id)

    need_sentence_audio = False
    sentence_text = (content.sentence or "").strip()
    if len(ordered_words) <= 1:
        content.sentence_audio_url = None
    elif not (content.sentence_audio_url and content.sentence_audio_url.strip()):
        if sentence_text:
            need_sentence_audio = True

    normal_word_tasks: dict[int, tuple[str, list[str]]] = {}
    syllable_tasks: dict[int, tuple[str, list[str]]] = {}

    for word_row in ordered_words:
        syllables_list = parse_syllabus_field(word_row.syllabus, word_row.word)

        if not (word_row.audio_url and word_row.audio_url.strip()):
            normal_word_tasks[word_row.id] = (word_row.word, syllables_list)

        existing_syllables = word_row.syllable_audio_url or []
        if len(existing_syllables) != len(syllables_list) or not all(
            isinstance(u, str) and u.strip() for u in existing_syllables
        ):
            syllable_tasks[word_row.id] = (word_row.word, syllables_list)

    if not need_sentence_audio and not normal_word_tasks and not syllable_tasks:
        return content

    with ThreadPoolExecutor(
        max_workers=4,
        thread_name_prefix="tts_level",
    ) as executor:
        future_sentence = (
            executor.submit(
                get_or_upload_sentence_audio,
                sentence=sentence_text,
                speed=speed_enum,
                storage=storage_svc,
            )
            if need_sentence_audio
            else None
        )

        future_normal_words = {
            wid: executor.submit(
                get_or_upload_word_audio,
                word=w_text,
                mode=TTSMode.NORMAL,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for wid, (w_text, syls) in normal_word_tasks.items()
        }

        future_syllables = {
            wid: executor.submit(
                get_or_upload_syllables_audio,
                word=w_text,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for wid, (w_text, syls) in syllable_tasks.items()
        }

        if future_sentence is not None:
            content.sentence_audio_url = future_sentence.result()

        for word_row in ordered_words:
            if word_row.id in future_normal_words:
                normal_url, _ = future_normal_words[word_row.id].result()
                word_row.audio_url = str(normal_url)

            if word_row.id in future_syllables:
                syllable_urls, _ = future_syllables[word_row.id].result()
                word_row.syllable_audio_url = syllable_urls

    db.commit()
    db.refresh(content)
    return content


def generate_and_store_level_items_audio(
    levels: list[ExtractedLevelItem],
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    storage: BaseStorageService | None = None,
) -> list[ResolvedLevelAudio]:
    """
    Resolves and uploads all 3 tiers of audio (Sentence, Word Normal, Word Syllables)
    for in-memory `levels` BEFORE creating `GameContent` and `ContentsWord` database rows.
    If S3 files already exist, reuses their URLs; otherwise generates via Gemini TTS concurrently.
    Propagates any exception on failure so the caller can abort / roll back cleanly.
    """
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)

    sentence_tasks: dict[int, str] = {}
    word_tasks: dict[tuple[int, int], tuple[str, list[str]]] = {}

    for l_idx, level in enumerate(levels):
        # Single-word rule: if level only has 1 word, skip sentence audio
        if len(level.words) > 1:
            sentence_text = (level.sentence or "").strip()
            if sentence_text:
                sentence_tasks[l_idx] = sentence_text

        for w_idx, word_item in enumerate(level.words):
            syllables_list = parse_syllabus_field(word_item.syllabus, word_item.word)
            word_tasks[(l_idx, w_idx)] = (word_item.word, syllables_list)

    with ThreadPoolExecutor(
        max_workers=4,
        thread_name_prefix="tts",
        initializer=None,
        initargs=(),
    ) as executor:
        future_sentences = {
            l_idx: executor.submit(
                get_or_upload_sentence_audio,
                sentence=s_text,
                speed=speed_enum,
                storage=storage_svc,
            )
            for l_idx, s_text in sentence_tasks.items()
        }

        future_normal_words = {
            key: executor.submit(
                get_or_upload_word_audio,
                word=w_text,
                mode=TTSMode.NORMAL,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for key, (w_text, syls) in word_tasks.items()
        }

        future_syllables = {
            key: executor.submit(
                get_or_upload_syllables_audio,
                word=w_text,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for key, (w_text, syls) in word_tasks.items()
        }

        resolved_levels: list[ResolvedLevelAudio] = []

        for l_idx, level in enumerate(levels):
            if len(level.words) == 1:
                sentence_url = None
            elif l_idx in future_sentences:
                sentence_url = future_sentences[l_idx].result()
            else:
                sentence_url = None

            resolved_words: list[ResolvedWordAudio] = []
            for w_idx, word_item in enumerate(level.words):
                key = (l_idx, w_idx)
                normal_url, resolved_syls = future_normal_words[key].result()
                syllable_urls, _ = future_syllables[key].result()

                resolved_words.append(
                    ResolvedWordAudio(
                        word=word_item.word,
                        syllables=resolved_syls,
                        audio_url=str(normal_url),
                        syllable_audio_url=syllable_urls,
                    )
                )

            resolved_levels.append(
                ResolvedLevelAudio(
                    sentence_audio_url=sentence_url,
                    words=resolved_words,
                )
            )

    return resolved_levels


def generate_and_store_game_audio(
    game_id: int,
    db: Session,
    speed: TTSSpeed | str = TTSSpeed.NORMAL,
    storage: BaseStorageService | None = None,
) -> dict[str, Any]:
    """
    Generates all 3 tiers of audio (Sentence, Word Normal, Word Syllables) for a game,
    uploads to AWS S3 (or reuses existing S3 objects), updates `game_contents.sentence_audio_url`,
    `contents_word.audio_url`, and `contents_word.syllable_audio_url` (varchar[]) in PostgreSQL,
    and returns the complete audio manifest.
    """
    storage_svc = storage or get_storage_service()
    speed_enum = _coerce_speed(speed)

    stmt = (
        select(Game)
        .options(
            joinedload(Game.progress)
            .selectinload(GameProgress.contents)
            .selectinload(GameContent.words)
        )
        .where(Game.id == game_id)
    )
    game = db.scalar(stmt)
    if not game or not game.progress:
        raise ValueError(f"Game with id={game_id} (or its progress) was not found.")

    ordered_contents = sorted(game.progress.contents, key=lambda c: c.id)

    # Step 1: Pre-filter by Database columns (skip items that already have valid URLs in DB)
    sentence_tasks: dict[int, str] = {}
    normal_word_tasks: dict[int, tuple[str, list[str]]] = {}
    syllable_tasks: dict[int, tuple[str, list[str]]] = {}

    for content in ordered_contents:
        ordered_words = sorted(content.words, key=lambda w: w.id)

        if len(ordered_words) == 1:
            content.sentence_audio_url = None
        elif not (content.sentence_audio_url and content.sentence_audio_url.strip()):
            sentence_text = (content.sentence or "").strip()
            if sentence_text:
                sentence_tasks[content.id] = sentence_text

        for word_row in ordered_words:
            syllables_list = parse_syllabus_field(word_row.syllabus, word_row.word)

            if not (word_row.audio_url and word_row.audio_url.strip()):
                normal_word_tasks[word_row.id] = (word_row.word, syllables_list)

            existing_syllables = word_row.syllable_audio_url or []
            if len(existing_syllables) != len(syllables_list) or not all(
                isinstance(u, str) and u.strip() for u in existing_syllables
            ):
                syllable_tasks[word_row.id] = (word_row.word, syllables_list)

    # Step 2: Check S3 & generate missing audio via Gemini TTS concurrently (up to 4 in parallel)
    with ThreadPoolExecutor(
        max_workers=4,
        thread_name_prefix="tts",
        initializer=None,
        initargs=(),
    ) as executor:
        future_sentences = {
            cid: executor.submit(
                get_or_upload_sentence_audio,
                sentence=s_text,
                speed=speed_enum,
                storage=storage_svc,
            )
            for cid, s_text in sentence_tasks.items()
        }

        future_normal_words = {
            wid: executor.submit(
                get_or_upload_word_audio,
                word=w_text,
                mode=TTSMode.NORMAL,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for wid, (w_text, syls) in normal_word_tasks.items()
        }

        future_syllables = {
            wid: executor.submit(
                get_or_upload_syllables_audio,
                word=w_text,
                speed=speed_enum,
                syllables_override=syls,
                storage=storage_svc,
            )
            for wid, (w_text, syls) in syllable_tasks.items()
        }

        manifest_contents: list[dict[str, Any]] = []

        # Step 3: Assign newly resolved S3 URLs or reuse existing DB URLs
        for content in ordered_contents:
            ordered_words = sorted(content.words, key=lambda w: w.id)

            # 1. Sentence Audio: if words only has a single item, skip sentence audio and leave sentence_audio_url as None; do NOT change sentence text
            if len(ordered_words) == 1:
                content.sentence_audio_url = None
            elif content.id in future_sentences:
                content.sentence_audio_url = future_sentences[content.id].result()

            words_manifest: list[dict[str, Any]] = []

            for word_row in ordered_words:
                syllables_list = parse_syllabus_field(word_row.syllabus, word_row.word)

                # 2. Word Normal Audio
                if word_row.id in future_normal_words:
                    normal_url, _ = future_normal_words[word_row.id].result()
                    word_row.audio_url = str(normal_url)

                # 3. Word Syllable Breakdown Audio (list[str] matching syllabus index)
                if word_row.id in future_syllables:
                    syllable_urls, _ = future_syllables[word_row.id].result()
                    word_row.syllable_audio_url = syllable_urls

                words_manifest.append({
                    "word_id": word_row.id,
                    "word": word_row.word,
                    "syllables": syllables_list,
                    "audio_url": word_row.audio_url,
                    "syllable_audio_url": word_row.syllable_audio_url,
                })

            manifest_contents.append({
                "game_content_id": content.id,
                "status": content.status,
                "sentence": content.sentence,
                "sentence_audio_url": content.sentence_audio_url,
                "audio_url": content.sentence_audio_url,
                "words": words_manifest,
            })

    db.commit()

    return {
        "game_id": game.id,
        "contents": manifest_contents,
    }
