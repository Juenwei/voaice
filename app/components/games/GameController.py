import json

from fastapi import FastAPI, Depends, HTTPException, status
from datetime import datetime
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.games.GameResponse import GameStartResponse
from app.schemas.games.GameRequest import GameStartRequest
from app.schemas.games.QuestionParserSchema import RefQuestionPayload

from app.models.games.Ref_TEMP import RefGame, RefCategory
from app.models.games.PhonemeModel import Phoneme
from app.models.games.GameModel import Game,GameProgress
from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme

app = FastAPI(title = "VoAIce Game Backend")

@app.post("/api/games/start", response_model=GameStartResponse, status_code=status.HTTP_201_CREATED)
def start_new_game(payload : GameStartRequest, db : Session = Depends(get_db)):
    # 1 Fetch master ref_game data according to pass in ID
    ref_game_data = db.get(RefGame, payload.ref_game_id)
    if not ref_game_data:
        # if not found
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"The ref_game with id ({payload.ref_game_id}) not found, game template not existed so game session create failed."
        )


    # 2. Parse & Validate the JSON structure inside the refGame table -> question column (ref_game.questions).
    extracted_data =  RefQuestionPayload.model_validate(ref_game_data.questions)
    category_id = payload.ref_category # or extracted_data.ref_category_id

    # 2.1 Pre-load the phonems into a lookup dictionary: (phonme_value, position) -> phoneme.id
    all_phonemes=db.scalars(select(Phoneme)).all()
    Phoneme_lookup: dict[tuple[str, int], int] = {
        (p.phoneme_value , p.phoneme_position) : p.id for p in all_phonemes
    }

    # 3. Insert single row into table "game"
    new_game_data = Game(
        # child_id=payload.child_id,
        ref_game_id=ref_game_data.id,
        ref_category_id=category_id
    )
    db.add(new_game_data)
    db.flush() # Generates new_game.id

    # 4. Insert single row into table "game_progresses" with default value (status='incomplete', game_at = datetime.now())
    new_progress_data = GameProgress(
        game_id=new_game_data.id,
        status="incomplete",
        game_at=datetime.now()
    )
    db.add(new_progress_data)
    db.flush()

    # 5. Insert rows into "game_contents" (1 record for every level in JSON)
    for level_item in extracted_data.levels:
        new_content_data = GameContent(
            game_progress_id = new_progress_data.id,
            status = "incomplete",
            sentence=level_item.sentence,
            img_url=level_item.img_url,
            video_url=level_item.video_url,
            tried_attempt=0,
            sentence_pcc_score=None
        )

        db.add(new_content_data)
        db.flush()

        # 5.1 Insert row for a word within the sentences
        for word_item in level_item.words:
            new_word_data = ContentsWord(
                game_content_id=new_content_data.id,
                word=word_item.word,
                syllabus=json.dumps(word_item.syllabus),  # This need double check
                substitution=None,
                addition=None,
                distortion=None,
                omission=None,
                score=None
            )
            db.add(new_word_data)
            db.flush()

            # 5.2 Insert row for the pointer on phoneme that exist in the word. 
            for p_item in word_item.phonemes:
                resolved_phoneme_id = p_item.phoneme_id
                if resolved_phoneme_id is None:
                    key = (p_item.phoneme_value or "",p_item.phoneme_position or 0)
                    resolved_phoneme_id = Phoneme_lookup.get(key)

                # Validation of given phoneme is match any phoneme in database
                if resolved_phoneme_id is None:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=(
                            f"Phoneme '{p_item.phoneme_value}' at position {p_item.phoneme_position} "
                            f"for word '{word_item.word}' does not exist in table 'phonemes'."
                        )
                    )

                # Creating row for junction tabel (contentword_phoneme)
                new_word_phoneme = ContentWordPhoneme(
                    contents_word_id=new_word_data.id,
                    phoneme_seq_order=p_item.phoneme_seq_order,  #This is the index of phoneme inside the word, not initial,medial and final
                    phoneme_id=resolved_phoneme_id
                )
                db.add(new_word_phoneme)

    # Commite the entire db transaction atomically
    db.commit()
    db.refresh(new_game_data)

    return new_game_data



