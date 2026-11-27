
from sqlalchemy.orm import Session

from app.models.games.GameContentModel import (
    ContentsWord,
    ContentWordPhoneme,
)
from app.models.games.PhonemeModel import Phoneme


def get_database_pronunciation(
    db: Session,
    contents_word_id: int,
    submitted_word: str
):
    """
    Retrieve expected phonemes for a word from the database.

    Returns:
        {
            "word": "Apple",
            "expected_phonemes": [...]
        }

        Returns None if no usable phoneme records exist.
    """

    # 1. Find the word using its database ID
    word_record = (
        db.query(ContentsWord)
        .filter(ContentsWord.id == contents_word_id)
        .first()
    )

    if word_record is None:
        raise ValueError(
            f"Word ID {contents_word_id} was not found."
        )

    # 2. Validate that the submitted word matches the database word
    if word_record.word.strip().lower() != submitted_word.strip().lower():
        raise ValueError(
            "Submitted word does not match the database word."
        )

    # 3. Retrieve phoneme links in the correct sequence
    phoneme_links = (
        db.query(ContentWordPhoneme)
        .filter(
            ContentWordPhoneme.contents_word_id == contents_word_id
        )
        .order_by(ContentWordPhoneme.phoneme_seq_order)
        .all()
    )

    if not phoneme_links:
        return None

    # 4. Get phoneme values from the Phoneme table
    expected_phonemes = []

    for link in phoneme_links:
        phoneme_record = (
            db.query(Phoneme)
            .filter(Phoneme.id == link.phoneme_id)
            .first()
        )

        if phoneme_record is None:
            return None

        expected_phonemes.append(
            phoneme_record.phoneme_value
        )

    # 5. Return the expected pronunciation
    return {
        "word": word_record.word,
        "expected_phonemes": expected_phonemes
    }
