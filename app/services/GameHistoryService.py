from typing import Any

from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.games import GameModel, GameContentModel


class GameHistoryService:

    @staticmethod
    def get_latest_games(
            child_id: int,
            category_id: int,
            game_id: int,
            db: Session
        ) -> dict[str, Any]:
        """
        Return recent game history and the performance summary used for generation.

        The history is limited to the latest three completions matching the child,
        game, and category. Sentence and syllable data is then loaded for those
        progress records, and completion metrics are averaged across the records.
        """

        stmt = (
            select(
                GameModel.GameCompletion,
                GameModel.GameProgress.id,
            )
            .join(GameModel.GameCompletion.progress)
            .join(GameModel.GameProgress.game)
            .where(
                GameModel.Game.child_id == child_id,
                GameModel.Game.ref_game_id == game_id,
                GameModel.Game.ref_category_id == category_id,
            )
            .order_by(GameModel.GameProgress.game_at.desc())
            .limit(3)
        )

        latest_games = db.execute(stmt).all()
        progress_ids = [progress_id for _, progress_id in latest_games]

        # Fetch content after limiting games so the limit applies to games, not sentences.
        sentences_by_progress_id: dict[int, list[str]] = {
            progress_id: [] for progress_id in progress_ids
        }
        syllable_counts: list[int] = []
        if progress_ids:
            sentence_stmt = (
                select(
                    GameContentModel.GameContent.game_progress_id,
                    GameContentModel.GameContent.sentence,
                )
                .where(GameContentModel.GameContent.game_progress_id.in_(progress_ids))
                .order_by(GameContentModel.GameContent.id)
            )
            for progress_id, sentence in db.execute(sentence_stmt):
                sentences_by_progress_id[progress_id].append(sentence)

            syllabus_stmt = (
                select(GameContentModel.ContentsWord.syllabus)
                .join(
                    GameContentModel.ContentsWord.game_content
                )
                .where(
                    GameContentModel.GameContent.game_progress_id.in_(progress_ids)
                )
            )
            for syllabus, in db.execute(syllabus_stmt):
                # Syllabus may be stored as comma-separated text or as a list.
                if isinstance(syllabus, str):
                    syllables = [item.strip() for item in syllabus.split(",") if item.strip()]
                elif isinstance(syllabus, list):
                    syllables = [str(item).strip() for item in syllabus if str(item).strip()]
                else:
                    syllables = []
                if syllables:
                    syllable_counts.append(len(syllables))

        game_results = [
            {
                "completion": completion,
                "game_progress_id": progress_id,
                "sentences": sentences_by_progress_id[progress_id],
            }
            for completion, progress_id in latest_games
        ]
        completed_words = [
            sentence
            for game in game_results
            for sentence in game["sentences"]
        ]
        game_count = len(latest_games)

        # Use generation defaults when there is no history for this child/game/category.
        def average_completion_metric(attribute: str, default: float) -> float:
            if not game_count:
                return default
            return sum(
                float(getattr(completion, attribute) or 0)
                for completion, _ in latest_games
            ) / game_count

        return {
            # "games": game_results,
            "completed_words": ", ".join(completed_words),
            "avg_attempts": average_completion_metric("avg_tried_attempt", 0),
            "avg_substitution": average_completion_metric("ovr_substitution", 0),
            "avg_omission": average_completion_metric("ovr_omission", 0),
            "avg_distortion": average_completion_metric("ovr_distortion", 0),
            "avg_addition": average_completion_metric("ovr_addition", 0),
            "avg_syllable": (
                sum(syllable_counts) / len(syllable_counts)
                if syllable_counts
                else 1
            ),
        }