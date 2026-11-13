from typing import Any, Sequence


class CalculateScoreService:
    @staticmethod
    def calculate_stars_flashcard(word_accuracy: float, tries_attempt: int) -> int:
        """
        Calculates the number of stars (0 to 4) awarded based on word accuracy percentage (0 to 100)
        and the number of attempts.

        Scoring tiers:
        - word_accuracy < 60: 0 stars
        - 60 <= word_accuracy < 70: 1 star
        - 70 <= word_accuracy < 80: 2 stars
        - 80 <= word_accuracy < 90: 3 stars
        - word_accuracy >= 90 and tries_attempt < 2: 4 stars (Maximum)
        - word_accuracy >= 90 and tries_attempt >= 2: 3 stars

        :param word_accuracy: Pronunciation accuracy percentage (0.0 to 100.0).
        :param tries_attempt: Number of attempts taken by the child.
        :return: Number of stars earned (0 to 4).
        """
        if word_accuracy >= 90.0:
            return 4 if tries_attempt < 2 else 3
        elif word_accuracy >= 80.0:
            return 3
        elif word_accuracy >= 70.0:
            return 2
        elif word_accuracy >= 60.0:
            return 1
        return 0

    @staticmethod
    def to_percentage_0_100(numerator: float, denominator: float) -> float:
        """Calculates (numerator / denominator) * 100 rounded to 2 decimal places (0.00 - 100.00)."""
        if denominator <= 0:
            return 0.00
        return round((numerator / denominator) * 100, 2)

    @staticmethod
    def is_soda_error_present(soda_json: dict | None) -> bool:
        """Returns True (+1 occurrence) if the JSONB column is not NULL and exists == True."""
        return isinstance(soda_json, dict) and soda_json.get("exists") is True

    @staticmethod
    def calculate_soda_percentages(
        sub_count: int,
        omi_count: int,
        dis_count: int,
        add_count: int,
        total_words: int,
    ) -> dict[str, float]:
        """
        Calculates SODA percentages from error counts and total words count.
        SODA Percentage (0.00 to 100.00) = (occurrences / total_words) * 100
        """
        return {
            "substitution": CalculateScoreService.to_percentage_0_100(sub_count, total_words),
            "omission": CalculateScoreService.to_percentage_0_100(omi_count, total_words),
            "distortion": CalculateScoreService.to_percentage_0_100(dis_count, total_words),
            "addition": CalculateScoreService.to_percentage_0_100(add_count, total_words),
        }

    @staticmethod
    def calculate_soda_from_contents(contents: Sequence[Any]) -> dict[str, Any]:
        """
        Iterates across game contents and words to accumulate SODA error counts
        and calculate their respective percentages.

        Returns dict with:
        - total_words: int
        - sub_count: int
        - omi_count: int
        - dis_count: int
        - add_count: int
        - accumulated_sentence_pcc: float
        - avg_substitution: float
        - avg_omission: float
        - avg_distortion: float
        - avg_addition: float
        """
        total_words = 0
        sub_count = 0
        omi_count = 0
        dis_count = 0
        add_count = 0
        accumulated_sentence_pcc = 0.0

        for content in contents:
            level_score = getattr(content, "sentence_pcc_score", None) or 0.0
            accumulated_sentence_pcc += level_score

            words = getattr(content, "words", []) or []
            for word in words:
                total_words += 1
                soda_errors = getattr(word, "soda_errors", None) if not isinstance(word, dict) else word.get("soda_errors")
                if isinstance(soda_errors, list):
                    for err in soda_errors:
                        if isinstance(err, dict):
                            err_type = err.get("type")
                            if err_type == "S":
                                sub_count += 1
                            elif err_type == "O":
                                omi_count += 1
                            elif err_type == "D":
                                dis_count += 1
                            elif err_type == "A":
                                add_count += 1
                else:
                    sub = getattr(word, "substitution", None) if not isinstance(word, dict) else word.get("substitution")
                    omi = getattr(word, "omission", None) if not isinstance(word, dict) else word.get("omission")
                    dis = getattr(word, "distortion", None) if not isinstance(word, dict) else word.get("distortion")
                    add = getattr(word, "addition", None) if not isinstance(word, dict) else word.get("addition")

                    if CalculateScoreService.is_soda_error_present(sub):
                        sub_count += 1
                    if CalculateScoreService.is_soda_error_present(omi):
                        omi_count += 1
                    if CalculateScoreService.is_soda_error_present(dis):
                        dis_count += 1
                    if CalculateScoreService.is_soda_error_present(add):
                        add_count += 1

        soda_pct = CalculateScoreService.calculate_soda_percentages(
            sub_count=sub_count,
            omi_count=omi_count,
            dis_count=dis_count,
            add_count=add_count,
            total_words=total_words,
        )

        return {
            "total_words": total_words,
            "sub_count": sub_count,
            "omi_count": omi_count,
            "dis_count": dis_count,
            "add_count": add_count,
            "accumulated_sentence_pcc": accumulated_sentence_pcc,
            "avg_substitution": soda_pct["substitution"],
            "avg_omission": soda_pct["omission"],
            "avg_distortion": soda_pct["distortion"],
            "avg_addition": soda_pct["addition"],
        }


# Module-level aliases for convenient direct imports
calculate_stars = CalculateScoreService.calculate_stars_flashcard
to_percentage_0_100 = CalculateScoreService.to_percentage_0_100
is_soda_error_present = CalculateScoreService.is_soda_error_present
calculate_soda_percentages = CalculateScoreService.calculate_soda_percentages
calculate_soda_from_contents = CalculateScoreService.calculate_soda_from_contents
