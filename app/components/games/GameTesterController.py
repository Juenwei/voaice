# import json

# from fastapi import FastAPI, Depends, HTTPException, Query, status
# from datetime import datetime
# from sqlalchemy import select
# from sqlalchemy.orm import Session

# from app.database import get_db
# from app.schemas.games.GameResponse import PhonemeResponse, GameStartResponse, RefGameResponse, GameContentResponse, ContentsWordResponse
# from app.schemas.games.GameRequest import GameStartRequest
# from app.schemas.games.QuestionParserSchema import RefQuestionPayload, ExtractedWordItem

# from app.models.RefCategoryModel import RefCategory
# from app.models.RefGameModel import RefGame
# from app.models.games.PhonemeModel import Phoneme
# from app.models.games.GameModel import Game,GameProgress
# from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme
from app.models.RefGameModel import RefGame
from app.models.games.PhonemeModel import Phoneme
from app.models.games.GameModel import Game,GameProgress
from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme

# app = FastAPI(title = "VoAIce Game Backend")

# #TODO Check : Done
# @app.get(
#     "/api/phonemes",
#     response_model=list[PhonemeResponse],
#     tags=["1. Reference Data (GET)"],
# )
# def get_all_phonemes(
#     is_vowel: bool | None = Query(default=None, description="Filter by vowel (true) or consonant (false)"),
#     db: Session = Depends(get_db),
# ):
#     """Test reading the 88 phonemes from table `phonemes`."""
#     stmt = select(Phoneme).order_by(Phoneme.id.asc())
#     if is_vowel is not None:
#         stmt = stmt.where(Phoneme.is_vowel == is_vowel)
#     return db.scalars(stmt).all()

# #TODO Check : Done
# @app.get(
#     "/api/ref-games/{ref_game_id}",
#     response_model=RefGameResponse,
#     tags=["1. Reference Data (GET)"],
# )
# def get_ref_game(ref_game_id: int, db: Session = Depends(get_db)):
#     """Test fetching a master `ref_game` row and viewing its raw JSONB `questions`."""
#     ref_game = db.get(RefGame, ref_game_id)
#     if not ref_game:
#         raise HTTPException(status_code=404, detail=f"ref_game id={ref_game_id} not found")
#     return ref_game

# #TODO Check : Done
# @app.get(
#     "/api/ref-games/{ref_game_id}/validate-json",
#     response_model=RefQuestionPayload,
#     tags=["1. Reference Data (GET)"],
# )
# def validate_ref_game_json(ref_game_id: int, db: Session = Depends(get_db)):
#     """Test extracting and validating the `questions` JSONB column without inserting anything."""
#     ref_game = db.get(RefGame, ref_game_id)
#     if not ref_game:
#         raise HTTPException(status_code=404, detail=f"ref_game id={ref_game_id} not found")
#     return RefQuestionPayload.model_validate(ref_game.questions)

# #TODO Check : 
# @app.post(
#     "/api/test/game-and-progress",
#     response_model=GameStartResponse,
#     status_code=status.HTTP_201_CREATED,
#     tags=["2. Step-by-Step Table Tests (POST)"],
# )
# def test_create_game_and_progress(
#     payload: GameStartRequest,
#     db: Session = Depends(get_db),
# ):
#     """
#     STEP A TEST: Only inserts 1 row into `game` and 1 row into `game_progresses`
#     (status='incomplete', game_at=datetime.now()). Does NOT create levels yet.
#     """
#     ref_game = db.get(RefGame, payload.ref_game_id)
#     if not ref_game:
#         raise HTTPException(status_code=404, detail=f"ref_game id={payload.ref_game_id} not found")

#     extracted = RefQuestionPayload.model_validate(ref_game.questions)
#     category_id = payload.ref_category or extracted.ref_category_id

#     new_game = Game(
#         child_id=payload.child_id,
#         ref_game_id=ref_game.id,
#         ref_category_id=category_id,
#     )
#     db.add(new_game)
#     db.flush()

#     new_progress = GameProgress(
#         game_id=new_game.id,
#         status="incomplete",
#         game_at=datetime.now(),
#     )
#     db.add(new_progress)
#     db.commit()
#     db.refresh(new_game)
#     return new_game


# @app.post(
#     "/api/test/game-contents/{game_progress_id}",
#     response_model=list[GameContentResponse],
#     status_code=status.HTTP_201_CREATED,
#     tags=["2. Step-by-Step Table Tests (POST)"],
# )
# def test_create_game_contents_only(
#     game_progress_id: int,
#     ref_game_id: int = Query(..., description="ref_game ID to extract level sentences from"),
#     db: Session = Depends(get_db),
# ):
#     """
#     STEP B TEST: Extracts levels from `ref_game.questions` and inserts rows into
#     `game_contents` (status='incomplete') for an existing `game_progress_id`.
#     """
#     progress = db.get(GameProgress, game_progress_id)
#     if not progress:
#         raise HTTPException(status_code=404, detail=f"game_progresses id={game_progress_id} not found")

#     ref_game = db.get(RefGame, ref_game_id)
#     if not ref_game:
#         raise HTTPException(status_code=404, detail=f"ref_game id={ref_game_id} not found")

#     extracted = RefQuestionPayload.model_validate(ref_game.questions)
#     created_contents: list[GameContent] = []

#     for level_item in extracted.levels:
#         new_content = GameContent(
#             game_progress_id=progress.id,
#             status="incomplete",
#             sentence=level_item.sentence,
#             img_url=level_item.img_url,
#             video_url=level_item.video_url,
#             tried_attempts=0,
#             sentence_pcc_score=None,
#         )
#         db.add(new_content)
#         created_contents.append(new_content)

#     db.commit()
#     for c in created_contents:
#         db.refresh(c)
#     return created_contents

# @app.post(
#     "/api/test/contents-words/{game_content_id}",
#     response_model=list[ContentsWordResponse],
#     status_code=status.HTTP_201_CREATED,
#     tags=["2. Step-by-Step Table Tests (POST)"],
# )
# def test_create_words_and_phonemes(
#     game_content_id: int,
#     words_payload: list[ExtractedWordItem],
#     db: Session = Depends(get_db),
# ):
#     """
#     STEP C TEST: Inserts words into `contents_word` (with NULL SODA & pcc score)
#     and maps their phonemes into `contentword_phoneme` for a specific `game_content_id`.
#     """
#     content = db.get(GameContent, game_content_id)
#     if not content:
#         raise HTTPException(status_code=404, detail=f"game_contents id={game_content_id} not found")

#     phoneme_lookup = get_phoneme_lookup_map(db)
#     created_words = create_words_and_phonemes_for_content(
#         db=db,
#         game_content_id=content.id,
#         words_list=words_payload,
#         phoneme_lookup=phoneme_lookup,
#     )
#     db.commit()
#     for w in created_words:
#         db.refresh(w)
#     return created_words

# def get_phoneme_lookup_map(db: Session) -> dict[tuple[str, int], int]:
#     """Loads all 88 phonemes into a dict: (phoneme_value, position) -> phoneme.id"""
#     all_phonemes = db.scalars(select(Phoneme)).all()
#     return {(p.phoneme_value, p.phoneme_position): p.id for p in all_phonemes}


# def create_words_and_phonemes_for_content(
#     db: Session,
#     game_content_id: int,
#     words_list: list[ExtractedWordItem],
#     phoneme_lookup: dict[tuple[str, int], int],
# ) -> list[ContentsWord]:
#     """Inserts rows into `contents_word` (NULL SODA/pcc_score) and `contentword_phoneme`."""
#     created_words: list[ContentsWord] = []

#     for word_item in words_list:
#         # Format syllabus list ["Ap", "ple"] into string for VARCHAR(100) column
#         syllabus_str = json.dumps(word_item.syllabus)

#         new_word = ContentsWord(
#             game_content_id=game_content_id,
#             word=word_item.word,
#             syllabus=syllabus_str,
#             substitution=None,
#             addition=None,
#             distortion=None,
#             omission=None,
#             pcc_score=None,
#         )
#         db.add(new_word)
#         db.flush()  # Generates new_word.id

#         for p_item in word_item.phonemes:
#             resolved_phoneme_id = p_item.phoneme_id
#             if resolved_phoneme_id is None:
#                 key = (p_item.phoneme_value or "", p_item.phoneme_position or 0)
#                 resolved_phoneme_id = phoneme_lookup.get(key)

#             if resolved_phoneme_id is None:
#                 raise HTTPException(
#                     status_code=status.HTTP_400_BAD_REQUEST,
#                     detail=(
#                         f"Phoneme '{p_item.phoneme_value}' at position {p_item.phoneme_position} "
#                         f"for word '{word_item.word}' not found in 'phonemes' table."
#                     ),
#                 )

#             new_word_phoneme = ContentWordPhoneme(
#                 contents_word_id=new_word.id,
#                 phoneme_seq_order=p_item.phoneme_seq_order,
#                 phoneme_id=resolved_phoneme_id,
#             )
#             db.add(new_word_phoneme)

#         created_words.append(new_word)

#     return created_words