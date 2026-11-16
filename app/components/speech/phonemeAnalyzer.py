
# =========================================================
# PHONEME ANALYZER
# =========================================================
# Compares expected phonemes with detected phonemes.
# Calculates pronunciation score and identifies possible
# Substitution, Omission and Addition errors.
# =========================================================

import re


# =========================================================
# SETTINGS
# =========================================================

SIMILAR_VOWEL_CREDIT = 0.5
MAX_EXTRA_PHONES = 6

SIMILAR_VOWELS = {
    frozenset(("u", "ʊ")),
    frozenset(("i", "ɪ")),
    frozenset(("e", "ɛ")),
    frozenset(("o", "ɔ")),
    frozenset(("ɑ", "a")),
    frozenset(("ʌ", "a")),
    frozenset(("æ", "a")),
    frozenset(("ə", "ʌ")),
    frozenset(("ə", "ɐ")),
}


# =========================================================
# NORMALIZE PHONEMES
# =========================================================

def normalize_phoneme(phone: str) -> str:
    """
    Normalize phoneme symbols before comparison.
    Removes length marks and stress digits.
    """

    phone = phone.strip().lower()

    # Remove length marks
    phone = phone.replace("ː", "").replace("ˑ", "")

    # Remove trailing stress digits, if present
    phone = re.sub(r"\d+$", "", phone)

    return phone


# =========================================================
# PHONEME MATCHING
# =========================================================

def phoneme_match_type(expected: str, actual: str) -> str:
    """
    Returns:
        match
        close_match
        different
    """

    expected = normalize_phoneme(expected)
    actual = normalize_phoneme(actual)

    if expected == actual:
        return "match"

    if frozenset((expected, actual)) in SIMILAR_VOWELS:
        return "close_match"

    return "different"


# =========================================================
# ALIGN EXPECTED AND ACTUAL PHONEMES
# =========================================================

def align_phones(expected: list[str], actual: list[str]) -> list[dict]:
    """
    Dynamic programming alignment.

    Identifies:
        MATCH
        CLOSE_MATCH
        SUBSTITUTION
        OMISSION
        ADDITION
    """

    n = len(expected)
    m = len(actual)

    dp = [[0.0] * (m + 1) for _ in range(n + 1)]

    # Initialize first column: omissions
    for i in range(1, n + 1):
        dp[i][0] = float(i)

    # Initialize first row: additions
    for j in range(1, m + 1):
        dp[0][j] = float(j)

    # Calculate alignment costs
    for i in range(1, n + 1):
        for j in range(1, m + 1):

            match_type = phoneme_match_type(
                expected[i - 1],
                actual[j - 1]
            )

            if match_type == "match":
                substitution_cost = 0.0

            elif match_type == "close_match":
                substitution_cost = SIMILAR_VOWEL_CREDIT

            else:
                substitution_cost = 1.0

            dp[i][j] = min(
                dp[i - 1][j - 1] + substitution_cost,
                dp[i - 1][j] + 1.0,
                dp[i][j - 1] + 1.0,
            )

    # Backtrack to identify operations
    operations = []
    i, j = n, m

    while i > 0 or j > 0:

        # Check diagonal: match, close match or substitution
        if i > 0 and j > 0:

            match_type = phoneme_match_type(
                expected[i - 1],
                actual[j - 1]
            )

            cost = (
                0.0 if match_type == "match"
                else SIMILAR_VOWEL_CREDIT if match_type == "close_match"
                else 1.0
            )

            if abs(dp[i][j] - (dp[i - 1][j - 1] + cost)) < 1e-9:

                if match_type == "match":
                    operation_type = "MATCH"

                elif match_type == "close_match":
                    operation_type = "CLOSE_MATCH"

                else:
                    operation_type = "SUBSTITUTION"

                operations.append({
                    "type": operation_type,
                    "expected": expected[i - 1],
                    "actual": actual[j - 1],
                    "expected_index": i - 1,
                    "actual_index": j - 1,
                })

                i -= 1
                j -= 1
                continue

        # Check omission
        if i > 0 and abs(dp[i][j] - (dp[i - 1][j] + 1.0)) < 1e-9:

            operations.append({
                "type": "OMISSION",
                "expected": expected[i - 1],
                "actual": None,
                "expected_index": i - 1,
                "actual_index": None,
            })

            i -= 1
            continue

        # Check addition
        if j > 0:

            operations.append({
                "type": "ADDITION",
                "expected": None,
                "actual": actual[j - 1],
                "expected_index": None,
                "actual_index": j - 1,
            })

            j -= 1
            continue

    operations.reverse()

    return operations


# =========================================================
# CLASSIFY POSSIBLE SODA ERRORS
# =========================================================

def classify_soda(operations: list[dict]) -> dict:
    """
    Classifies alignment differences into SODA categories.

    Note:
    Distortion cannot reliably be determined from simple
    phoneme sequence alignment alone.
    """

    soda = {
        "substitution": [],
        "omission": [],
        "addition": [],
        "distortion": [],
    }

    for operation in operations:

        operation_type = operation["type"]

        if operation_type == "SUBSTITUTION":
            soda["substitution"].append({
                "expected": operation["expected"],
                "actual": operation["actual"],
            })

        elif operation_type == "OMISSION":
            soda["omission"].append({
                "expected": operation["expected"],
                "actual": None,
            })

        elif operation_type == "ADDITION":
            soda["addition"].append({
                "expected": None,
                "actual": operation["actual"],
            })

    return soda


# =========================================================
# ASSESS ONE PRONUNCIATION
# =========================================================

def assess(expected: list[str], actual: list[str]) -> dict:
    """
    Compare one expected pronunciation with actual phonemes.
    """

    if not expected or not actual:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "soda": {
                "substitution": [],
                "omission": [],
                "addition": [],
                "distortion": [],
            },
            "message": "Expected or detected phonemes are missing.",
        }

    expected = [normalize_phoneme(p) for p in expected]
    actual = [normalize_phoneme(p) for p in actual]

    if any(not p for p in expected + actual):
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "soda": {
                "substitution": [],
                "omission": [],
                "addition": [],
                "distortion": [],
            },
            "message": "Invalid phoneme data.",
        }

    if len(actual) > len(expected) + MAX_EXTRA_PHONES:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "soda": {
                "substitution": [],
                "omission": [],
                "addition": [],
                "distortion": [],
            },
            "message": "Too many detected phonemes to assess reliably.",
        }

    operations = align_phones(expected, actual)

    total_cost = sum(
        0.0 if op["type"] == "MATCH"
        else SIMILAR_VOWEL_CREDIT if op["type"] == "CLOSE_MATCH"
        else 1.0
        for op in operations
    )

    denominator = max(len(expected), len(actual), 1)

    score = max(
        0.0,
        (1.0 - total_cost / denominator) * 100
    )

    score = round(score, 1)

    has_hard_error = any(
        op["type"] in ("SUBSTITUTION", "OMISSION", "ADDITION")
        for op in operations
    )

    if not has_hard_error and score >= 90:
        status = "LIKELY_MATCH"

    elif score >= 75:
        status = "GOOD_EFFORT"

    else:
        status = "POSSIBLE_DIFFERENCE"

    soda = classify_soda(operations)

    return {
        "score": score,
        "status": status,
        "expected_phonemes": expected,
        "actual_phonemes": actual,
        "operations": operations,
        "soda": soda,
        "message": "Pronunciation assessment completed.",
    }


# =========================================================
# ASSESS MULTIPLE EXPECTED PRONUNCIATIONS
# =========================================================

def assess_best_pronunciation(
    expected_candidates: list[list[str]],
    actual: list[str]
) -> dict:
    """
    Some words have multiple valid pronunciations.

    Assess all candidates and select the best matching result.
    """

    if not expected_candidates:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "soda": {
                "substitution": [],
                "omission": [],
                "addition": [],
                "distortion": [],
            },
            "message": "No expected pronunciation was found.",
        }

    results = [
        assess(expected, actual)
        for expected in expected_candidates
    ]

    valid_results = [
        result for result in results
        if result["score"] is not None
    ]

    if not valid_results:
        return results[0]

    return max(
        valid_results,
        key=lambda result: result["score"]
    )

# =========================================================
# SENTENCE ASSESSMENT
# =========================================================

def assess_sentence(
    words: list[str],
    expected_by_word: list[list[str]],
    actual: list[str],
) -> dict:
    """
    Assess a complete sentence and calculate individual
    word scores.

    words:
        ["The", "rabbit", "is", "eating"]

    expected_by_word:
        [
            ["ð", "ə"],
            ["ɹ", "æ", "b", "ɪ", "t"],
            ...
        ]

    actual:
        All phonemes detected from the complete recording.
    """

    empty_soda = {
        "substitution": [],
        "omission": [],
        "addition": [],
        "distortion": [],
    }

    if not words or not expected_by_word or not actual:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "expected_phonemes": [],
            "actual_phonemes": actual or [],
            "operations": [],
            "word_results": [],
            "soda": empty_soda,
            "message": "Sentence could not be assessed.",
        }

    if len(words) != len(expected_by_word):
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "expected_phonemes": [],
            "actual_phonemes": actual,
            "operations": [],
            "word_results": [],
            "soda": empty_soda,
            "message": "Word and pronunciation counts do not match.",
        }

    # -----------------------------------------------------
    # 1. COMBINE EXPECTED PHONEMES
    # -----------------------------------------------------

    expected = []
    word_spans = []

    for word, word_phones in zip(words, expected_by_word):

        start_index = len(expected)

        normalized_phones = [
            normalize_phoneme(phone)
            for phone in word_phones
        ]

        expected.extend(normalized_phones)

        end_index = len(expected)

        word_spans.append({
            "word": word,
            "start": start_index,
            "end": end_index,
        })

    actual = [
        normalize_phoneme(phone)
        for phone in actual
    ]

    if not expected or not actual:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "expected_phonemes": expected,
            "actual_phonemes": actual,
            "operations": [],
            "word_results": [],
            "soda": empty_soda,
            "message": "No usable phonemes found.",
        }

    if any(not phone for phone in expected + actual):
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "expected_phonemes": expected,
            "actual_phonemes": actual,
            "operations": [],
            "word_results": [],
            "soda": empty_soda,
            "message": "Invalid phoneme data.",
        }

    # -----------------------------------------------------
    # 2. ALIGN COMPLETE SENTENCE
    # -----------------------------------------------------

    operations = align_phones(expected, actual)

    # -----------------------------------------------------
    # 3. CALCULATE OVERALL SENTENCE SCORE
    # -----------------------------------------------------

    total_cost = sum(
        0.0 if op["type"] == "MATCH"
        else SIMILAR_VOWEL_CREDIT
        if op["type"] == "CLOSE_MATCH"
        else 1.0
        for op in operations
    )

    denominator = max(len(expected), len(actual), 1)

    overall_score = round(
        max(0.0, (1.0 - total_cost / denominator) * 100),
        1
    )

    has_hard_error = any(
        op["type"] in (
            "SUBSTITUTION",
            "OMISSION",
            "ADDITION"
        )
        for op in operations
    )

    if not has_hard_error and overall_score >= 90:
        overall_status = "LIKELY_MATCH"
    elif overall_score >= 75:
        overall_status = "GOOD_EFFORT"
    else:
        overall_status = "POSSIBLE_DIFFERENCE"

    # -----------------------------------------------------
    # 4. CLASSIFY OVERALL SODA
    # -----------------------------------------------------

    overall_soda = classify_soda(operations)

    # -----------------------------------------------------
    # 5. MAP OPERATIONS TO INDIVIDUAL WORDS
    # -----------------------------------------------------

    word_operations = [[] for _ in words]

    current_word_index = 0

    for operation in operations:

        expected_index = operation["expected_index"]

        if expected_index is not None:

            for index, span in enumerate(word_spans):
                if span["start"] <= expected_index < span["end"]:
                    current_word_index = index
                    break

        else:
            # An addition has no expected index.
            # Associate it with the current word in the alignment.
            current_word_index = min(
                current_word_index,
                len(words) - 1
            )

        word_operations[current_word_index].append(operation)

    # -----------------------------------------------------
    # 6. CALCULATE INDIVIDUAL WORD SCORES
    # -----------------------------------------------------

    word_results = []

    for index, word in enumerate(words):

        word_expected = expected_by_word[index]

        operations_for_word = word_operations[index]

        word_actual = [
            op["actual"]
            for op in operations_for_word
            if op["actual"] is not None
        ]

        if not word_expected or not word_actual:
            word_results.append({
                "word": word,
                "expected_phonemes": word_expected,
                "actual_phonemes": word_actual,
                "score": None,
                "status": "UNABLE_TO_ASSESS",
                "soda": empty_soda.copy(),
            })
            continue

        word_cost = sum(
            0.0 if op["type"] == "MATCH"
            else SIMILAR_VOWEL_CREDIT
            if op["type"] == "CLOSE_MATCH"
            else 1.0
            for op in operations_for_word
        )

        word_denominator = max(
            len(word_expected),
            len(word_actual),
            1
        )

        word_score = round(
            max(0.0, (1.0 - word_cost / word_denominator) * 100),
            1
        )

        word_has_hard_error = any(
            op["type"] in (
                "SUBSTITUTION",
                "OMISSION",
                "ADDITION"
            )
            for op in operations_for_word
        )

        if not word_has_hard_error and word_score >= 90:
            word_status = "LIKELY_MATCH"
        elif word_score >= 75:
            word_status = "GOOD_EFFORT"
        else:
            word_status = "POSSIBLE_DIFFERENCE"

        word_soda = classify_soda(operations_for_word)

        word_results.append({
            "word": word,
            "expected_phonemes": word_expected,
            "actual_phonemes": word_actual,
            "score": word_score,
            "status": word_status,
            "soda": word_soda,
        })

    # -----------------------------------------------------
    # 7. RETURN SENTENCE ASSESSMENT
    # -----------------------------------------------------

    return {
        "score": overall_score,
        "status": overall_status,
        "expected_phonemes": expected,
        "actual_phonemes": actual,
        "operations": operations,
        "word_results": word_results,
        "soda": overall_soda,
        "message": "Sentence assessment completed.",
    }
