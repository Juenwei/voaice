"""Seed additive local-only demo data for the Analytics page.

Run from the server directory with:
    .venv\\Scripts\\python.exe -m app.seed_analytics_mock
"""

from datetime import datetime, timedelta, timezone
import json

from sqlalchemy import text

from app.database import engine

DEMO_CHILD_ID = 2
DEMO_GAME_NAME = "Analytics Demo - Mock Only"
DEMO_CATEGORY_NAME = "Analytics Demo Category - Mock Only"
SYLLABLE_SAMPLE_GAME_NAME = "Analytics Syllable Samples - Mock Only"
GAME_COUNT = 10

VOWEL_AE = "/\u00e6/"
VOWEL_AO = "/\u0254\u02d0/"
VOWEL_IH = "/\u026a/"
VOWEL_UH = "/\u028c/"
VOWEL_UW = "/u\u02d0/"
VOWEL_EH = "/e/"
VOWEL_AI = "/a\u026a/"
PHONEME_G = "/\u0261/"
PHONEME_DZH = "/d\u0292/"
VOWEL_SCHWA = "/\u0259/"
VOWEL_I_LONG = "/i\u02d0/"
VOWEL_AH_LONG = "/\u0251\u02d0/"

WORDS = [
    ("1", "cat", [("/k/", 1), (VOWEL_AE, 0), ("/t/", 3)], {}),
    ("1", "dog", [("/d/", 1), (VOWEL_AO, 0), (PHONEME_G, 3)],
     {"substitution": {"\u0261": True}}),
    ("1", "fish", [("/f/", 1), (VOWEL_IH, 0), ("/\u0283/", 3)], {}),
    ("1", "sun", [("/s/", 1), (VOWEL_UH, 0), ("/n/", 3)],
     {"omission": {"s": True}}),
    ("1", "moon", [("/m/", 1), (VOWEL_UW, 0), ("/n/", 3)], {}),
    ("1", "pig", [("/p/", 1), (VOWEL_IH, 0), (PHONEME_G, 3)], {}),
    ("1", "run", [("/r/", 1), (VOWEL_UH, 0), ("/n/", 3)],
     {"distortion": {"r": True}}),
    ("1", "jump", [(PHONEME_DZH, 1), (VOWEL_UH, 0), ("/m/", 2), ("/p/", 3)],
     {"substitution": {"d\u0292": True}}),
    ("1", "cup", [("/k/", 1), (VOWEL_UH, 0), ("/p/", 3)], {}),
    ("1", "bed", [("/b/", 1), (VOWEL_EH, 0), ("/d/", 3)],
     {"addition": {"t": True}}),
    ("1", "bike", [("/b/", 1), (VOWEL_AI, 0), ("/k/", 3)], {}),
    ("1", "cat", [("/k/", 1), (VOWEL_AE, 0), ("/t/", 3)],
     {"omission": {"t": True}}),
    ("1", "dog", [("/d/", 1), (VOWEL_AO, 0), (PHONEME_G, 3)], {}),
    ("1", "fish", [("/f/", 1), (VOWEL_IH, 0), ("/\u0283/", 3)],
     {"distortion": {"\u0283": True}}),
    ("1", "sun", [("/s/", 1), (VOWEL_UH, 0), ("/n/", 3)], {}),
    ("1", "moon", [("/m/", 1), (VOWEL_UW, 0), ("/n/", 3)],
     {"substitution": {"m": True}}),
    ("1", "pig", [("/p/", 1), (VOWEL_IH, 0), (PHONEME_G, 3)],
     {"addition": {"t": True}}),
    ("1", "run", [("/r/", 1), (VOWEL_UH, 0), ("/n/", 3)], {}),
    ("1", "jump", [(PHONEME_DZH, 1), (VOWEL_UH, 0), ("/m/", 2), ("/p/", 3)], {}),
    ("1", "cup", [("/k/", 1), (VOWEL_UH, 0), ("/p/", 3)],
     {"substitution": {"k": True}}),
]

SODA_PERCENTAGES = [
    (12, 4, 8, 2),
    (8, 10, 4, 1),
    (15, 5, 6, 3),
    (10, 8, 12, 2),
    (6, 4, 5, 1),
    (14, 7, 9, 4),
    (9, 12, 6, 2),
    (11, 5, 10, 3),
    (7, 9, 4, 1),
    (13, 6, 8, 2),
]

SYLLABLE_SAMPLE_WORDS = [
    (
        "2",
        "rabbit",
        [
            ("/r/", 1),
            (VOWEL_AE, 0),
            ("/b/", 2),
            (VOWEL_IH, 0),
            ("/t/", 3),
        ],
        {},
    ),
    (
        "2",
        "tiger",
        [
            ("/t/", 1),
            (VOWEL_AI, 0),
            (PHONEME_G, 2),
            (VOWEL_SCHWA, 0),
            ("/r/", 3),
        ],
        {"substitution": {"g": True}},
    ),
    (
        "3",
        "banana",
        [
            ("/b/", 1),
            (VOWEL_SCHWA, 0),
            ("/n/", 2),
            (VOWEL_AE, 0),
            ("/n/", 2),
            (VOWEL_SCHWA, 0),
        ],
        {},
    ),
    (
        "3",
        "tomato",
        [
            ("/t/", 1),
            (VOWEL_SCHWA, 0),
            ("/m/", 2),
            (VOWEL_AH_LONG, 0),
            ("/t/", 3),
            (VOWEL_SCHWA, 0),
        ],
        {"omission": {"t": True}},
    ),
]


def _next_id(connection, table: str) -> int:
    return int(
        connection.execute(
            text(f'SELECT COALESCE(MAX(id), 0) + 1 FROM "{table}"')
        ).scalar_one()
    )


def _reference_id(connection, table: str, name: str, description: str) -> int:
    existing_id = connection.execute(
        text(f'SELECT id FROM "{table}" WHERE name = :name LIMIT 1'),
        {"name": name},
    ).scalar_one_or_none()
    if existing_id is not None:
        return int(existing_id)

    reference_id = _next_id(connection, table)
    if table == "ref_game":
        connection.execute(
            text(
                """
                INSERT INTO ref_game (id, name, description, questions)
                VALUES (:id, :name, :description, CAST(:questions AS json))
                """
            ),
            {
                "id": reference_id,
                "name": name,
                "description": description,
                "questions": json.dumps([]),
            },
        )
    else:
        connection.execute(
            text(
                """
                INSERT INTO ref_category (id, name, description)
                VALUES (:id, :name, :description)
                """
            ),
            {"id": reference_id, "name": name, "description": description},
        )
    return reference_id


def _existing_seed_status(connection) -> str:
    existing = int(
        connection.execute(
            text("SELECT COUNT(*) FROM game WHERE child_id = :child_id"),
            {"child_id": DEMO_CHILD_ID},
        ).scalar_one()
    )
    if existing == 0:
        return "new"
    if existing < GAME_COUNT:
        raise RuntimeError(
            f"Refusing to seed: child_id {DEMO_CHILD_ID} already has "
            f"{existing} games, expected either 0 or {GAME_COUNT}."
        )

    marker_count = int(
        connection.execute(
            text(
                """
                SELECT COUNT(*)
                FROM game AS game
                JOIN ref_game AS ref ON ref.id = game.ref_game_id
                WHERE game.child_id = :child_id AND ref.name = :name
                """
            ),
            {"child_id": DEMO_CHILD_ID, "name": DEMO_GAME_NAME},
        ).scalar_one()
    )
    completion_count = int(
        connection.execute(
            text(
                """
                SELECT COUNT(*)
                FROM game AS game
                JOIN game_progresses AS progress ON progress.game_id = game.id
                JOIN game_completions AS completion
                    ON completion.game_progress_id = progress.id
                WHERE game.child_id = :child_id
                """
            ),
            {"child_id": DEMO_CHILD_ID},
        ).scalar_one()
    )
    if marker_count == GAME_COUNT and completion_count >= GAME_COUNT:
        return "already_seeded"
    raise RuntimeError(
        f"Refusing to seed: child_id {DEMO_CHILD_ID} has existing non-demo "
        "or incomplete game records."
    )


def _seed_syllable_examples(connection) -> None:
    existing_examples = int(
        connection.execute(
            text(
                """
                SELECT COUNT(*)
                FROM game AS game
                JOIN ref_game AS ref ON ref.id = game.ref_game_id
                WHERE game.child_id = :child_id AND ref.name = :name
                """
            ),
            {"child_id": DEMO_CHILD_ID, "name": SYLLABLE_SAMPLE_GAME_NAME},
        ).scalar_one()
    )
    if existing_examples:
        if existing_examples != 1:
            raise RuntimeError(
                "Refusing to seed syllable samples: found multiple sample games."
            )
        print("Two- and three-syllable mock samples already exist; nothing changed.")
        return

    ref_game_id = _reference_id(
        connection,
        "ref_game",
        SYLLABLE_SAMPLE_GAME_NAME,
        "Local-only two- and three-syllable Analytics examples.",
    )
    category_id = _reference_id(
        connection,
        "ref_category",
        DEMO_CATEGORY_NAME,
        "Local-only mock category for Analytics demo data.",
    )
    phoneme_rows = connection.execute(
        text(
            "SELECT id, phoneme_value, phoneme_position, is_vowel "
            "FROM phonemes"
        )
    ).all()
    phoneme_lookup = {
        (row.phoneme_value, int(row.phoneme_position)): (
            int(row.id),
            bool(row.is_vowel),
        )
        for row in phoneme_rows
    }
    missing_targets = sorted(
        {
            target
            for _, _, targets, _ in SYLLABLE_SAMPLE_WORDS
            for target in targets
            if target not in phoneme_lookup
        }
    )
    if missing_targets:
        raise RuntimeError(
            "The local phoneme inventory is missing required mappings: "
            f"{missing_targets}"
        )

    game_id = _next_id(connection, "game")
    progress_id = _next_id(connection, "game_progresses")
    completion_id = _next_id(connection, "game_completions")
    content_id = _next_id(connection, "game_contents")
    word_id = _next_id(connection, "contents_word")
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    connection.execute(
        text(
            """
            INSERT INTO game (id, ref_game_id, ref_category_id, child_id)
            VALUES (:id, :ref_game_id, :category_id, :child_id)
            """
        ),
        {
            "id": game_id,
            "ref_game_id": ref_game_id,
            "category_id": category_id,
            "child_id": DEMO_CHILD_ID,
        },
    )
    connection.execute(
        text(
            """
            INSERT INTO game_progresses (id, game_id, status, game_at)
            VALUES (:id, :game_id, 'completed', :game_at)
            """
        ),
        {"id": progress_id, "game_id": game_id, "game_at": now},
    )
    connection.execute(
        text(
            """
            INSERT INTO game_completions (
                id, game_progress_id, avg_subtitution, avg_omission,
                avg_distortion, avg_addition, avg_score
            )
            VALUES (:id, :progress_id, 8, 6, 5, 2, 85)
            """
        ),
        {"id": completion_id, "progress_id": progress_id},
    )
    connection.execute(
        text(
            """
            INSERT INTO game_contents (
                id, game_progress_id, status, sentence,
                tried_attempts, img_url
            )
            VALUES (
                :id, :progress_id, 'completed',
                'Rabbit, tiger, banana, and tomato.',
                1, ''
            )
            """
        ),
        {"id": content_id, "progress_id": progress_id},
    )

    for word_index, (syllables, word, targets, errors) in enumerate(
        SYLLABLE_SAMPLE_WORDS
    ):
        consonants = [
            target for target in targets if not phoneme_lookup[target][1]
        ]
        incorrect = sum(
            any(
                flag is True
                and str(symbol).strip("/").lower()
                == target[0].strip("/").lower()
                for error_map in errors.values()
                for symbol, flag in error_map.items()
            )
            for target in consonants
        )
        current_word_id = word_id + word_index
        connection.execute(
            text(
                """
                INSERT INTO contents_word (
                    id, word, syllabus, pcc_score, game_content_id,
                    substitution, addition, distortion, omission
                )
                VALUES (
                    :id, :word, :syllables, :pcc_score, :content_id,
                    CAST(:substitution AS jsonb),
                    CAST(:addition AS jsonb),
                    CAST(:distortion AS jsonb),
                    CAST(:omission AS jsonb)
                )
                """
            ),
            {
                "id": current_word_id,
                "word": word,
                "syllables": syllables,
                "pcc_score": round(
                    (len(consonants) - incorrect) / len(consonants) * 100, 2
                ),
                "content_id": content_id,
                **{
                    category: json.dumps(errors.get(category, {}))
                    for category in (
                        "substitution",
                        "addition",
                        "distortion",
                        "omission",
                    )
                },
            },
        )
        for sequence_order, (value, position) in enumerate(targets, 1):
            connection.execute(
                text(
                    """
                    INSERT INTO contentword_phoneme (
                        contents_word_id, phoneme_id, phoneme_seq_order
                    )
                    VALUES (:word_id, :phoneme_id, :sequence_order)
                    """
                ),
                {
                    "word_id": current_word_id,
                    "phoneme_id": phoneme_lookup[(value, position)][0],
                    "sequence_order": sequence_order,
                },
            )
    print("Seeded two 2-syllable and two 3-syllable word examples.")


def seed() -> None:
    with engine.begin() as connection:
        status = _existing_seed_status(connection)
        if status == "already_seeded":
            _seed_syllable_examples(connection)
            print(
                f"Base Analytics demo data already exists for child_id "
                f"{DEMO_CHILD_ID}."
            )
            return

        ref_game_id = _reference_id(
            connection,
            "ref_game",
            DEMO_GAME_NAME,
            "Local-only mock game data for exercising Analytics.",
        )
        category_id = _reference_id(
            connection,
            "ref_category",
            DEMO_CATEGORY_NAME,
            "Local-only mock category for Analytics demo data.",
        )

        phoneme_rows = connection.execute(
            text(
                "SELECT id, phoneme_value, phoneme_position, is_vowel "
                "FROM phonemes"
            )
        ).all()
        phoneme_ids = {
            (row.phoneme_value, int(row.phoneme_position)): int(row.id)
            for row in phoneme_rows
        }
        missing_targets = sorted(
            {
                target
                for _, _, targets, _ in WORDS
                for target in targets
                if target not in phoneme_ids
            }
        )
        if missing_targets:
            raise RuntimeError(
                "The local phoneme inventory is missing required mappings: "
                f"{missing_targets}"
            )

        game_id = _next_id(connection, "game")
        progress_id = _next_id(connection, "game_progresses")
        completion_id = _next_id(connection, "game_completions")
        content_id = _next_id(connection, "game_contents")
        word_id = _next_id(connection, "contents_word")
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        word_index = 0

        for game_index in range(GAME_COUNT):
            current_game_id = game_id + game_index
            current_progress_id = progress_id + game_index
            current_completion_id = completion_id + game_index
            current_content_id = content_id + game_index
            game_date = now - timedelta(days=GAME_COUNT - game_index - 1)

            connection.execute(
                text(
                    """
                    INSERT INTO game (id, ref_game_id, ref_category_id, child_id)
                    VALUES (:id, :ref_game_id, :category_id, :child_id)
                    """
                ),
                {
                    "id": current_game_id,
                    "ref_game_id": ref_game_id,
                    "category_id": category_id,
                    "child_id": DEMO_CHILD_ID,
                },
            )
            connection.execute(
                text(
                    """
                    INSERT INTO game_progresses
                        (id, game_id, status, game_at)
                    VALUES (:id, :game_id, 'completed', :game_at)
                    """
                ),
                {
                    "id": current_progress_id,
                    "game_id": current_game_id,
                    "game_at": game_date,
                },
            )
            substitution, omission, distortion, addition = SODA_PERCENTAGES[
                game_index
            ]
            connection.execute(
                text(
                    """
                    INSERT INTO game_completions (
                        id, game_progress_id, avg_subtitution, avg_omission,
                        avg_distortion, avg_addition, avg_score
                    )
                    VALUES (
                        :id, :progress_id, :substitution, :omission,
                        :distortion, :addition, :score
                    )
                    """
                ),
                {
                    "id": current_completion_id,
                    "progress_id": current_progress_id,
                    "substitution": substitution,
                    "omission": omission,
                    "distortion": distortion,
                    "addition": addition,
                    "score": 82 - game_index,
                },
            )
            connection.execute(
                text(
                    """
                    INSERT INTO game_contents (
                        id, game_progress_id, status, sentence,
                        tried_attempts, img_url
                    )
                    VALUES (
                        :id, :progress_id, 'completed',
                        'Practice words from the Analytics demo set.',
                        1, ''
                    )
                    """
                ),
                {"id": current_content_id, "progress_id": current_progress_id},
            )

            for syllabus, word, targets, errors in WORDS[
                game_index * 2 : game_index * 2 + 2
            ]:
                consonant_count = 0
                correct_count = 0
                for value, _position in targets:
                    is_vowel = next(
                        row.is_vowel
                        for row in phoneme_rows
                        if row.phoneme_value == value
                        and int(row.phoneme_position) == _position
                    )
                    if not is_vowel:
                        consonant_count += 1
                        has_error = any(
                            any(
                                str(symbol).strip("/").lower()
                                == value.strip("/").lower()
                                and flag is True
                                for symbol, flag in error_map.items()
                            )
                            for error_map in errors.values()
                        )
                        if not has_error:
                            correct_count += 1

                current_word_id = word_id + word_index
                word_index += 1
                error_json = {
                    category: json.dumps(errors.get(category, {}))
                    for category in (
                        "substitution",
                        "addition",
                        "distortion",
                        "omission",
                    )
                }
                connection.execute(
                    text(
                        """
                        INSERT INTO contents_word (
                            id, word, syllabus, pcc_score, game_content_id,
                            substitution, addition, distortion, omission
                        )
                        VALUES (
                            :id, :word, :syllabus, :pcc_score, :content_id,
                            CAST(:substitution AS jsonb),
                            CAST(:addition AS jsonb),
                            CAST(:distortion AS jsonb),
                            CAST(:omission AS jsonb)
                        )
                        """
                    ),
                    {
                        "id": current_word_id,
                        "word": word,
                        "syllabus": syllabus,
                        "pcc_score": (
                            round(correct_count / consonant_count * 100, 2)
                            if consonant_count
                            else None
                        ),
                        "content_id": current_content_id,
                        **error_json,
                    },
                )
                for sequence_order, (value, position) in enumerate(targets, 1):
                    connection.execute(
                        text(
                            """
                            INSERT INTO contentword_phoneme (
                                contents_word_id, phoneme_id, phoneme_seq_order
                            )
                            VALUES (:word_id, :phoneme_id, :sequence_order)
                            """
                        ),
                        {
                            "word_id": current_word_id,
                            "phoneme_id": phoneme_ids[(value, position)],
                            "sequence_order": sequence_order,
                        },
                    )

        _seed_syllable_examples(connection)

    print(
        f"Seeded {GAME_COUNT} completed demo games and {word_index} words "
        f"for child_id {DEMO_CHILD_ID} in the local database."
    )


if __name__ == "__main__":
    seed()
