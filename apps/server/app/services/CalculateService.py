from collections.abc import Mapping
from typing import Any, Sequence

# SODA Error Severity Weights (1.0 = Accurate, 0.0 = Omission)
SODA_WEIGHTS: dict[str, float] = {
    "NONE": 1.0,  # Accurate production
    "D": 0.65,    # Distortion (recognizable, slightly slurred/lisped)
    "A": 0.50,    # Addition (target sound present + extra sound inserted)
    "S": 0.25,    # Substitution (replaced with another phoneme)
    "O": 0.00,    # Omission (sound completely dropped)
}


class CalculateScoreService:
    SODA_WEIGHTS = SODA_WEIGHTS

    @staticmethod
    def calculate_stars_flashcard(word_accuracy: float, tries_attempt: int) -> int:
        """
        Calculates the number of stars (0 to 4) awarded based on word accuracy percentage (0 to 100)
        and the number of attempts.

        Scoring tiers:
        - word_accuracy < 30.0: 0 stars (Failed)
        - 30.0 <= word_accuracy < 40.0: 1 star (Passing threshold)
        - 40.0 <= word_accuracy < 50.0: 2 stars
        - 50.0 <= word_accuracy < 55.0: 3 stars
        - word_accuracy >= 55.0 and tries_attempt < 2: 4 stars (Maximum)
        - word_accuracy >= 55.0 and tries_attempt >= 2: 3 stars

        :param word_accuracy: Pronunciation accuracy percentage (0.0 to 100.0).
        :param tries_attempt: Number of attempts taken by the child.
        :return: Number of stars earned (0 to 4).
        """
        if word_accuracy >= 55.0:
            return 4 if tries_attempt < 2 else 3
        elif word_accuracy >= 50.0:
            return 3
        elif word_accuracy >= 40.0:
            return 2
        elif word_accuracy >= 30.0:
            return 1
        return 0

    # Alias for calculate_stars_flashcard
    calculate_stars = calculate_stars_flashcard

    PASSING_THRESHOLD: float = 30.0

    @staticmethod
    def is_pass(word_accuracy: float, threshold: float = 30.0) -> bool:
        """
        Determines whether the user passed or failed based on word accuracy.
        A score >= threshold (default 30.0%) is considered passing (earning >= 1 star).

        :param word_accuracy: Pronunciation accuracy percentage (0.0 to 100.0).
        :param threshold: Minimum passing accuracy percentage (default: 30.0).
        :return: True if passed, False otherwise.
        """
        if word_accuracy is None:
            return False
        return float(word_accuracy) >= threshold

    # Aliases
    is_passed = is_pass
    check_pass = is_pass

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

    @staticmethod
    def calculate_avg_pcc(
        scores: Sequence[float | int | None] | Sequence[Any],
    ) -> float:
        """
        Calculates the average PCC score rounded to 2 decimal places.

        Accepts:
        - A sequence of numeric scores (e.g., [80.5, 95.0, 100.0])
        - A sequence of objects or dicts containing a 'pcc_score' attribute/key

        Returns 0.00 if the sequence is empty.
        """
        if not scores:
            return 0.00

        total = 0.0
        for item in scores:
            if item is None:
                continue
            if isinstance(item, (int, float)):
                total += float(item)
            elif isinstance(item, dict):
                val = item.get("pcc_score")
                if val is not None:
                    total += float(val)
            else:
                val = getattr(item, "pcc_score", None)
                if val is not None:
                    total += float(val)

        return round(total / float(len(scores)), 2)

    @staticmethod
    def _parse_soda_type(item: Any) -> str:
        """
        Normalizes any SODA item (str, dict, Pydantic model, or model instance)
        to one of the canonical keys: "NONE", "D", "A", "S", "O".
        """
        if item is None:
            return "NONE"
        if isinstance(item, str):
            val = item.strip().upper()
            if val in SODA_WEIGHTS:
                return val
            if val in ("", "CORRECT", "ACCURATE", "NORMAL"):
                return "NONE"
            if val.startswith("D"):
                return "D"
            if val.startswith("A"):
                return "A"
            if val.startswith("S"):
                return "S"
            if val.startswith("O"):
                return "O"
            return "NONE"

        if isinstance(item, dict):
            raw = item.get("type") or item.get("error_type") or item.get("soda_type")
            return CalculateScoreService._parse_soda_type(raw)

        raw = (
            getattr(item, "type", None)
            or getattr(item, "error_type", None)
            or getattr(item, "soda_type", None)
        )
        return CalculateScoreService._parse_soda_type(raw)

    @staticmethod
    def calculate_normal_pcc(
        evaluations_or_correct: Sequence[str | dict[str, Any] | Any] | int | float,
        total_consonants: int | None = None,
    ) -> float:
        """
        Calculates Normal/Standard Percentage of Consonants Correct (PCC) (0.00 to 100.00).

        Formula: (correct_consonants / total_consonants) * 100
        In binary PCC, only accurate consonants ("NONE") are counted as correct (1.0).
        Any SODA error ("D", "A", "S", "O") is scored as 0.0.

        Usage:
        - By counts: calculate_normal_pcc(correct_consonants=3, total_consonants=4) -> 75.00
        - By evaluations list: calculate_normal_pcc(["NONE", "D", "NONE", "S"]) -> 50.00
        - By errors list + total: calculate_normal_pcc([{"type": "S"}], total_consonants=4) -> 75.00
        """
        # Case 1: Numeric correct count passed directly
        if isinstance(evaluations_or_correct, (int, float)):
            if total_consonants is None or total_consonants <= 0:
                return 0.00
            correct = max(0.0, float(evaluations_or_correct))
            total = float(total_consonants)
            return round(min(100.0, (correct / total) * 100.0), 2)

        # Case 2: Sequence of evaluations or error items
        if not isinstance(evaluations_or_correct, Sequence) or len(evaluations_or_correct) == 0:
            if total_consonants and total_consonants > 0:
                return 100.00
            return 0.00

        error_count = 0
        explicit_none_count = 0

        for item in evaluations_or_correct:
            err_type = CalculateScoreService._parse_soda_type(item)
            if err_type == "NONE":
                explicit_none_count += 1
            else:
                error_count += 1

        if total_consonants is not None:
            if total_consonants <= 0:
                return 0.00
            total = total_consonants
            if total >= len(evaluations_or_correct):
                correct = total - error_count
            else:
                correct = explicit_none_count
        else:
            total = len(evaluations_or_correct)
            correct = explicit_none_count

        if total <= 0:
            return 0.00
        return round(min(100.0, max(0.0, (correct / total) * 100.0)), 2)

    @staticmethod
    def calculate_weighted_pcc(
        evaluations_or_errors: Sequence[str | dict[str, Any] | Any] | Mapping[str, int],
        total_consonants: int | None = None,
    ) -> float:
        """
        Calculates Weighted Percentage of Consonants Correct (WPCC) (0.00 to 100.00)
        using SODA error severity weights:
        - "NONE": 1.00 (Accurate production)
        - "D":    0.65 (Distortion)
        - "A":    0.50 (Addition)
        - "S":    0.25 (Substitution)
        - "O":    0.00 (Omission)

        Formula: (total_weight / total_consonants) * 100

        Usage:
        - Sequence of all consonant evaluations:
          calculate_weighted_pcc(["NONE", "D", "NONE", "S"]) -> 72.50
        - Sequence of error entries with total_consonants:
          calculate_weighted_pcc(errors=[{"type": "D"}, {"type": "S"}], total_consonants=4) -> 72.50
        - Dictionary of SODA error counts with total_consonants:
          calculate_weighted_pcc(error_counts={"D": 1, "S": 1}, total_consonants=4) -> 72.50
        """
        if isinstance(evaluations_or_errors, Mapping):
            weight_sum = 0.0
            counted_items = 0
            for key, count in evaluations_or_errors.items():
                err_type = CalculateScoreService._parse_soda_type(key)
                w = SODA_WEIGHTS.get(err_type, 1.0)
                weight_sum += w * count
                counted_items += count

            if total_consonants is not None:
                if total_consonants <= 0:
                    return 0.00
                total = total_consonants
                if total > counted_items:
                    weight_sum += (total - counted_items) * SODA_WEIGHTS["NONE"]
            else:
                total = counted_items

            if total <= 0:
                return 0.00
            return round(min(100.0, max(0.0, (weight_sum / total) * 100.0)), 2)

        if not isinstance(evaluations_or_errors, Sequence) or len(evaluations_or_errors) == 0:
            if total_consonants and total_consonants > 0:
                return 100.00
            return 0.00

        weight_sum = 0.0
        for item in evaluations_or_errors:
            err_type = CalculateScoreService._parse_soda_type(item)
            w = SODA_WEIGHTS.get(err_type, 1.0)
            weight_sum += w

        if total_consonants is not None:
            if total_consonants <= 0:
                return 0.00
            total = total_consonants
            if total >= len(evaluations_or_errors):
                extra_accurate = total - len(evaluations_or_errors)
                weight_sum += extra_accurate * SODA_WEIGHTS["NONE"]
        else:
            total = len(evaluations_or_errors)

        if total <= 0:
            return 0.00
        return round(min(100.0, max(0.0, (weight_sum / total) * 100.0)), 2)


# Module-level aliases for convenient direct imports
calculate_stars = CalculateScoreService.calculate_stars_flashcard
is_pass = CalculateScoreService.is_pass
is_passed = CalculateScoreService.is_passed
check_pass = CalculateScoreService.check_pass
to_percentage_0_100 = CalculateScoreService.to_percentage_0_100
is_soda_error_present = CalculateScoreService.is_soda_error_present
calculate_soda_percentages = CalculateScoreService.calculate_soda_percentages
calculate_soda_from_contents = CalculateScoreService.calculate_soda_from_contents
calculate_avg_pcc = CalculateScoreService.calculate_avg_pcc
calculate_normal_pcc = CalculateScoreService.calculate_normal_pcc
calculate_weighted_pcc = CalculateScoreService.calculate_weighted_pcc

__all__ = [
    "SODA_WEIGHTS",
    "CalculateScoreService",
    "calculate_stars",
    "is_pass",
    "is_passed",
    "check_pass",
    "to_percentage_0_100",
    "is_soda_error_present",
    "calculate_soda_percentages",
    "calculate_soda_from_contents",
    "calculate_avg_pcc",
    "calculate_normal_pcc",
    "calculate_weighted_pcc",
]
