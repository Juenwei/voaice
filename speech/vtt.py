
import csv
import os
import random
import re
import time
from pathlib import Path


import cmudict
import numpy as np
import sounddevice as sd
import torch
from transformers import (
    Wav2Vec2FeatureExtractor,
    Wav2Vec2ForCTC,
    Wav2Vec2PhonemeCTCTokenizer,
)

# Windows keyboard polling lets Enter stop recording without blocking the microphone.
if os.name == "nt":
    import msvcrt
else:
    msvcrt = None


# ------------------------- SETTINGS -------------------------

BASE_DIR = Path(__file__).resolve().parent
WORDS_FILE = BASE_DIR / "mock_words.csv"
SENTENCES_FILE = BASE_DIR / "mock_sentences.csv"
MODEL_ID = "facebook/wav2vec2-lv-60-espeak-cv-ft"
SAMPLE_RATE = 16000
CHANNELS = 1
BLOCK_SIZE = 1024
CALIBRATION_SECONDS = 0.4
START_TIMEOUT_SECONDS = 6.0
SILENCE_SECONDS = 2.0
MAX_RECORD_SECONDS = 8.0
MIN_AUDIO_SECONDS = 0.30
# Microphone input is int16. Adjust MIN_SPEECH_RMS if your mic is very quiet.
MIN_SPEECH_RMS = 100
NOISE_MULTIPLIER = 2.5
PRE_ROLL_SECONDS = 0.20
MAX_EXTRA_PHONES = 6
FILLER_PHONE_SEQUENCES = []
# ------------------------- WORD LIST -------------------------

def load_words():
    """Load a simple one-column CSV containing target words."""
    if not WORDS_FILE.exists():
        raise FileNotFoundError(
            f"Cannot find {WORDS_FILE.name}. Put it in the same folder as this script."
        )

    with WORDS_FILE.open("r", newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames or "target_word" not in reader.fieldnames:
            raise ValueError("CSV must contain one column named: target_word")
        words = []
        for row in reader:
            word = (row.get("target_word") or "").strip().lower()
            if word:
                words.append(word)

    if not words:
        raise ValueError("No valid target words were found in the CSV.")
    return words


def load_sentences():
    """Load full reading sentences from mock_sentences.csv."""
    if not SENTENCES_FILE.exists():
        raise FileNotFoundError(
            f"Cannot find {SENTENCES_FILE.name}. Create it beside this script."
        )

    with SENTENCES_FILE.open("r", newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames or "target_sentence" not in reader.fieldnames:
            raise ValueError(
                "Sentence CSV must contain one column named: target_sentence"
            )
        sentences = []
        for row in reader:
            sentence = (row.get("target_sentence") or "").strip()
            if sentence:
                sentences.append(sentence)

    if not sentences:
        raise ValueError("No valid sentences were found in the sentence CSV.")
    return sentences


# ------------------------- MODEL -------------------------

def load_model():
    print(f"\nLoading model: {MODEL_ID}")
    print("The first run downloads approximately 1.2 GB. Please wait.")
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    # This is the model's actual phoneme tokenizer, not the generic text tokenizer.
    tokenizer = Wav2Vec2PhonemeCTCTokenizer.from_pretrained(
        MODEL_ID,
        do_phonemize=False,
    )
    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained(MODEL_ID)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL_ID)
    model.to(device)
    model.eval()
    if tokenizer.pad_token_id is None:
        raise RuntimeError("Model tokenizer has no CTC blank/pad token.")
    print(f"Model loaded on: {device}")
    return model, tokenizer, feature_extractor, device
# ------------------------- EXPECTED PRONUNCIATION: CMUDICT -------------------------
# CMUdict stores pronunciations in ARPAbet. Wav2Vec2's tokenizer expects
# phonetic symbols, so convert each ARPAbet phone to an IPA-like symbol first.
# This mapping is an approximation; check tokenizer compatibility on your machine.
ARPABET_TO_IPA = {
    "AA": "ɑ", "AE": "æ", "AH": "ʌ", "AO": "ɔ", "AW": "aʊ", "AY": "aɪ",
    "B": "b", "CH": "tʃ", "D": "d", "DH": "ð", "EH": "ɛ", "ER": "ɝ",
    "EY": "eɪ", "F": "f", "G": "ɡ", "HH": "h", "IH": "ɪ", "IY": "i",
    "JH": "dʒ", "K": "k", "L": "l", "M": "m", "N": "n", "NG": "ŋ",
    "OW": "oʊ", "OY": "ɔɪ", "P": "p", "R": "ɹ", "S": "s", "SH": "ʃ",
    "T": "t", "TH": "θ", "UH": "ʊ", "UW": "u", "V": "v", "W": "w",
    "Y": "j", "Z": "z", "ZH": "ʒ",
}

# Some CMUdict phones have more than one IPA representation. The first
# representation is preferred; alternatives are used ONLY if the tokenizer
# confirms that the symbol exists in this model's vocabulary.
ARPABET_ALTERNATIVES = {
    "ER": ("ɝ", "ɚ", "ɜ˞", "ɜː", "ɜ", "əɹ"),
    "G": ("ɡ", "g"),
    "R": ("ɹ", "r"),
}

def tokenizer_supports_phone(phone, tokenizer):
    """Return True only when the model tokenizer recognises this phone."""
    encoded = tokenizer(
        phone,
        add_special_tokens=False,
        return_attention_mask=False,
    )
    ids = list(encoded["input_ids"])
    return bool(ids) and (
        tokenizer.unk_token_id is None or tokenizer.unk_token_id not in ids
    )

def choose_ipa_phone(arpabet_phone, tokenizer):
    """Choose a tokenizer-supported IPA representation, preserving vowel stress."""
    base_phone = arpabet_phone.rstrip("012")
    primary = ARPABET_TO_IPA.get(base_phone)
    if primary is None:
        raise ValueError(f"Unsupported CMUdict phone: {arpabet_phone}")

    # CMUdict marks the common unstressed pronunciation of the article "a"
    # as AH0. In connected speech this is normally schwa /ə/, not /ʌ/.
    # Keep stressed AH1/AH2 mapped to /ʌ/.
    if arpabet_phone == "AH0":
        options = ("ə", "ʌ")
    else:
        options = ARPABET_ALTERNATIVES.get(base_phone, (primary,))

    # Ensure the primary mapping is checked if it was not already listed.
    if primary not in options:
        options = tuple(options) + (primary,)

    for candidate in options:
        if tokenizer_supports_phone(candidate, tokenizer):
            return candidate

    raise ValueError(
        f"CMUdict phone {arpabet_phone} has no supported IPA mapping in this "
        f"Wav2Vec2 tokenizer. Tried: {', '.join(options)}"
    )

def cmu_arpabet_to_ipa(arpabet_phones, tokenizer):
    """Convert ARPAbet phones using symbols verified against the model tokenizer."""
    return [choose_ipa_phone(phone, tokenizer) for phone in arpabet_phones]

def make_expected_pronunciations(word, tokenizer):
    """
    Return dictionary pronunciations encoded with this model's own vocabulary.
    Unsupported phones are reported explicitly rather than silently guessed.
    """
    entries = cmudict.dict().get(word.lower())
    if not entries:
        raise LookupError(
            f"'{word}' was not found in CMU Pronouncing Dictionary. "
            "Please choose another practice word."
        )

    candidates = []
    seen = set()
    errors = []

    for arpabet in entries:
        try:
            ipa_phones = cmu_arpabet_to_ipa(arpabet, tokenizer)
            ipa_text = " ".join(ipa_phones)
            encoded = tokenizer(
                ipa_text,
                add_special_tokens=False,
                return_attention_mask=False,
            )
            ids = list(encoded["input_ids"])
            if not ids:
                errors.append("The pronunciation produced no model tokens.")
                continue
            unk_id = tokenizer.unk_token_id
            if unk_id is not None and unk_id in ids:
                errors.append(f"Tokenizer still returned an unknown token for {ipa_text}.")
                continue

            model_phones = tokenizer.convert_ids_to_tokens(ids)
            key = tuple(model_phones)
            if key in seen:
                continue
            seen.add(key)
            candidates.append({
                "arpabet": " ".join(arpabet),
                "ipa": ipa_text,
                "phones": model_phones,
            })
        except ValueError as exc:
            errors.append(str(exc))

    if not candidates:
        detail = errors[0] if errors else "No compatible pronunciation was found."
        raise ValueError(
            f"CMUdict found '{word}', but the model tokenizer cannot represent "
            f"its expected pronunciation. {detail}"
        )
    return candidates

# ------------------------- RECORDING -------------------------

def record_one_attempt(max_record_seconds=None, silence_seconds=None, prompt_label="word"):
    """Record audio; stop with Enter or automatically after trailing silence.

    Manual Enter-to-stop is supported in the Windows terminal. On other
    operating systems, the silence timeout remains available.
    """
    max_record_seconds = max_record_seconds or MAX_RECORD_SECONDS
    silence_seconds = silence_seconds or SILENCE_SECONDS
    frames = []
    calibration = []
    pre_roll = []
    calibration_blocks = max(
        1, round(CALIBRATION_SECONDS * SAMPLE_RATE / BLOCK_SIZE)
    )
    pre_roll_limit = max(
        1, round(PRE_ROLL_SECONDS * SAMPLE_RATE / BLOCK_SIZE)
    )
    speech_started = False
    silent_seconds = 0.0
    session_start = time.monotonic()
    speech_start = None
    print(f"\nListening... Say the {prompt_label} after the short pause.")
    print(f"Press Enter to stop manually (or wait {silence_seconds:.1f}s for auto-stop).")
    try:
        with sd.InputStream(
            samplerate=SAMPLE_RATE,
            channels=CHANNELS,
            dtype="int16",
            blocksize=BLOCK_SIZE,
        ) as stream:
            while True:
                data, overflowed = stream.read(BLOCK_SIZE)
                if overflowed:
                    print("\nWarning: microphone buffer overflow.")
                chunk = np.asarray(data[:, 0], dtype=np.int16).copy()
                rms = float(np.sqrt(np.mean(chunk.astype(np.float32) ** 2)))
                elapsed = time.monotonic() - session_start

                # Check for Enter without stopping or blocking microphone capture.
                # Only stop manually after speech has started, so an accidental
                # early Enter does not create an empty recording.
                if msvcrt is not None and msvcrt.kbhit():
                    key = msvcrt.getch()
                    if key in (b"\r", b"\n") and speech_started:
                        print("\nRecording stopped manually.")
                        break

                if len(calibration) < calibration_blocks:
                    calibration.append(rms)
                    pre_roll.append(chunk)
                    if len(pre_roll) > pre_roll_limit:
                        pre_roll.pop(0)
                    continue
                noise_floor = float(np.median(calibration))
                threshold = max(MIN_SPEECH_RMS, noise_floor * NOISE_MULTIPLIER)
                if rms >= threshold:
                    if not speech_started:
                        speech_started = True
                        speech_start = time.monotonic()
                        frames.extend(pre_roll)
                        print("Speech detected.")
                    frames.append(chunk)
                    silent_seconds = 0.0
                elif speech_started:
                    frames.append(chunk)
                    silent_seconds += len(chunk) / SAMPLE_RATE
                    if silent_seconds >= silence_seconds:
                        print("Recording finished.")
                        break
                else:
                    if elapsed >= START_TIMEOUT_SECONDS:
                        print("No speech detected. Please try again.")
                        return None
                    pre_roll.append(chunk)
                    if len(pre_roll) > pre_roll_limit:
                        pre_roll.pop(0)
                if (
                    speech_start is not None
                    and time.monotonic() - speech_start >= max_record_seconds
                ):
                    print("Maximum recording time reached.")
                    break
    except Exception as exc:
        print(f"Microphone error: {type(exc).__name__}: {exc}")
        return None
    if not frames:
        return None
    audio_int16 = np.concatenate(frames)
    audio = audio_int16.astype(np.float32) / 32768.0
    if len(audio) / SAMPLE_RATE < MIN_AUDIO_SECONDS:
        print("Recording was too short. Please try again.")
        return None
    peak = float(np.max(np.abs(audio)))
    rms = float(np.sqrt(np.mean(audio ** 2)))
    print(f"Captured {len(audio) / SAMPLE_RATE:.2f} seconds.")
    print(f"Audio level — peak: {peak:.3f}, RMS: {rms:.4f}")
    if peak < 0.005:
        print("The recording is very quiet. Check microphone volume and distance.")
    return audio
# ------------------------- KEEP THE LAST SPOKEN WORD -------------------------

def select_last_utterance(audio):
    """
    Split a recording at clear pauses and return the final speech segment.
    This helps when a child says the target word more than once.
    It is a lightweight energy-based splitter, not a full speech recognizer.
    """
    if audio is None or len(audio) == 0:
        return audio

    frame_size = int(SAMPLE_RATE * 0.02)  # 20 ms frames
    if len(audio) < frame_size * 2:
        return audio

    usable_length = (len(audio) // frame_size) * frame_size
    frames = audio[:usable_length].reshape(-1, frame_size)
    rms_values = np.sqrt(np.mean(frames ** 2, axis=1))
    peak_rms = float(np.max(rms_values)) if len(rms_values) else 0.0
    if peak_rms < 0.003:
        return audio

    # Dynamic threshold helps accommodate different microphone volumes.
    threshold = max(0.004, peak_rms * 0.12)
    voiced = rms_values >= threshold

    # Fill short gaps (e.g. pauses between syllables or stop consonants).
    max_gap_frames = 22  # 440 ms; helps keep slow syllables together
    i = 0
    while i < len(voiced):
        if voiced[i]:
            i += 1
            continue
        gap_start = i
        while i < len(voiced) and not voiced[i]:
            i += 1
        gap_length = i - gap_start
        left_voiced = gap_start > 0 and voiced[gap_start - 1]
        right_voiced = i < len(voiced) and voiced[i]
        if left_voiced and right_voiced and gap_length <= max_gap_frames:
            voiced[gap_start:i] = True

    segments = []
    i = 0
    while i < len(voiced):
        if not voiced[i]:
            i += 1
            continue
        start_frame = i
        while i < len(voiced) and voiced[i]:
            i += 1
        end_frame = i
        if end_frame - start_frame >= 6:  # discard bursts shorter than 120 ms
            segments.append((start_frame, end_frame))

    if not segments:
        return audio

    start_frame, end_frame = segments[-1]
    start_sample = max(0, start_frame * frame_size - int(0.08 * SAMPLE_RATE))
    end_sample = min(len(audio), end_frame * frame_size + int(0.12 * SAMPLE_RATE))

    if len(segments) > 1:
        print(f"Detected {len(segments)} speech parts. Using the last one.")
    return audio[start_sample:end_sample]


# ------------------------- PHONEME DETECTION -------------------------

def detect_phonemes(audio, model, tokenizer, feature_extractor, device):
    if audio is None or len(audio) == 0:
        return []
    inputs = feature_extractor(
        audio,
        sampling_rate=SAMPLE_RATE,
        return_tensors="pt",
        padding=True,
    )
    input_values = inputs.input_values.to(device)
    with torch.inference_mode():
        logits = model(input_values).logits
    # Standard CTC greedy decoding, as shown in the model card.
    predicted_ids = torch.argmax(logits, dim=-1)
    decoded = tokenizer.batch_decode(predicted_ids, group_tokens=True)[0]
    # The phoneme tokenizer separates phones with spaces.
    return [p for p in decoded.strip().split() if p]
# ------------------------- FLEXIBLE PHONEME ALIGNMENT / SCORE -------------------------
# A colon-like length mark (ː) changes vowel duration, not the basic vowel
# identity. For this child-friendly practice mode, /u/ and /uː/ count as a match.
# Similar-but-not-identical vowel pairs receive partial credit, not full credit.

SIMILAR_VOWEL_PAIRS = {
    frozenset(("u", "ʊ")),  # Related, but still distinct vowel sounds
    frozenset(("i", "ɪ")),
    frozenset(("e", "ɛ")),
    frozenset(("o", "ɔ")),
    # Broad-vowel outputs sometimes produced by this model.
    # These receive partial credit, never a full match.
    frozenset(("ɑ", "a")),
    frozenset(("ʌ", "a")),
    frozenset(("æ", "a")),
    # Weak /ə/ in short function words (e.g. "a") can be decoded as a nearby
    # vowel by this general-purpose model. Give partial, not full, credit.
    frozenset(("ə", "ʌ")),
    frozenset(("ə", "ɐ")),
}
SIMILAR_VOWEL_CREDIT = 0.5


def normalize_phoneme(phone):
    """
    Normalize harmless output notation.
    A trailing digit is treated as a stress/tone marker, not a separate phone.
    Long-vowel marks are ignored for this practice comparison.
    """
    value = (phone or "").strip().replace("ː", "").replace("ˑ", "")
    value = re.sub(r"\d+$", "", value)
    return value


def phoneme_match_type(expected, actual):
    """Return exact, close, or different after normalizing vowel length."""
    expected_norm = normalize_phoneme(expected)
    actual_norm = normalize_phoneme(actual)

    if expected_norm == actual_norm:
        return "match"

    if frozenset((expected_norm, actual_norm)) in SIMILAR_VOWEL_PAIRS:
        return "close_match"

    return "different"


def align_phones(expected, actual):
    """Weighted alignment: exact=0 cost, close vowel=0.5, edit=1."""
    n, m = len(expected), len(actual)
    dp = [[0.0] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        dp[i][0] = float(i)
        back[i][0] = "omission"
    for j in range(1, m + 1):
        dp[0][j] = float(j)
        back[0][j] = "addition"

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            match_type = phoneme_match_type(expected[i - 1], actual[j - 1])
            if match_type == "match":
                diagonal = (dp[i - 1][j - 1], "match")
            elif match_type == "close_match":
                diagonal = (dp[i - 1][j - 1] + (1 - SIMILAR_VOWEL_CREDIT), "close_match")
            else:
                diagonal = (dp[i - 1][j - 1] + 1.0, "substitution")

            choices = [
                diagonal,
                (dp[i - 1][j] + 1.0, "omission"),
                (dp[i][j - 1] + 1.0, "addition"),
            ]
            dp[i][j], back[i][j] = min(choices, key=lambda item: item[0])

    operations = []
    i, j = n, m
    while i > 0 or j > 0:
        op = back[i][j]
        if op in ("match", "close_match", "substitution"):
            operations.append({
                "type": op,
                "expected": expected[i - 1],
                "actual": actual[j - 1],
                "expected_index": i - 1,
                "actual_index": j - 1,
            })
            i -= 1
            j -= 1
        elif op == "omission":
            operations.append({
                "type": op, "expected": expected[i - 1], "actual": None,
                "expected_index": i - 1, "actual_index": None,
            })
            i -= 1
        elif op == "addition":
            operations.append({
                "type": op, "expected": None, "actual": actual[j - 1],
                "expected_index": max(0, i - 1), "actual_index": j - 1,
            })
            j -= 1
        else:
            break

    operations.reverse()
    return dp[n][m], operations


# Filler words are removed only at the beginning/end of a decoded utterance.
# We deliberately do NOT remove phonemes from the middle of a target word.
FILLER_WORDS = ("uh", "um", "umm", "eh", "ah", "oh", "hmm", "er", "ooo")
FILLER_PHONE_SEQUENCES = []

def build_filler_phone_sequences(tokenizer):
    """Build filler patterns using the same CMUdict + model tokenizer pipeline."""
    patterns = []
    dictionary = cmudict.dict()
    for filler in FILLER_WORDS:
        for pronunciation in dictionary.get(filler, []):
            try:
                phones = cmu_arpabet_to_ipa(pronunciation, tokenizer)
                encoded = tokenizer(
                    " ".join(phones),
                    add_special_tokens=False,
                    return_attention_mask=False,
                )
                ids = list(encoded["input_ids"])
                if ids and (
                    tokenizer.unk_token_id is None
                    or tokenizer.unk_token_id not in ids
                ):
                    token_sequence = tokenizer.convert_ids_to_tokens(ids)
                    if token_sequence and token_sequence not in patterns:
                        patterns.append(token_sequence)
            except (ValueError, KeyError):
                continue
    return patterns

def strip_edge_fillers(actual, expected, filler_patterns):
    """
    Remove only known filler-phone sequences at the edges.
    Returns the remaining phones and counts removed from each edge.
    """
    phones = list(actual)
    removed_prefix = 0
    removed_suffix = 0
    minimum_remaining = max(1, len(expected) - 1)

    changed = True
    while changed:
        changed = False

        # Remove a known filler at the beginning only if enough phones remain
        # for the target word to be assessed.
        for pattern in sorted(filler_patterns, key=len, reverse=True):
            if (
                len(phones) - len(pattern) >= minimum_remaining
                and phones[:len(pattern)] == pattern
            ):
                phones = phones[len(pattern):]
                removed_prefix += len(pattern)
                changed = True
                break
        if changed:
            continue

        # Then check the end of the utterance.
        for pattern in sorted(filler_patterns, key=len, reverse=True):
            if (
                len(phones) - len(pattern) >= minimum_remaining
                and phones[-len(pattern):] == pattern
            ):
                phones = phones[:-len(pattern)]
                removed_suffix += len(pattern)
                changed = True
                break

    return phones, removed_prefix, removed_suffix

def assess(expected, actual, filler_patterns=None):
    """
    Align the complete decoded target utterance after removing recognised
    filler words only at its edges. Unknown extra sounds remain scoreable.
    """
    if not expected or not actual:
        return {
            "score": None, "status": "UNABLE_TO_ASSESS",
            "operations": [], "actual_used": [],
            "ignored_prefix_phones": 0, "ignored_suffix_phones": 0,
        }

    filler_patterns = filler_patterns or []
    cleaned, removed_prefix, removed_suffix = strip_edge_fillers(
        actual, expected, filler_patterns
    )

    if not cleaned or len(cleaned) > len(expected) + MAX_EXTRA_PHONES:
        return {
            "score": None, "status": "UNABLE_TO_ASSESS",
            "operations": [], "actual_used": cleaned,
            "ignored_prefix_phones": removed_prefix,
            "ignored_suffix_phones": removed_suffix,
        }

    total_cost, operations = align_phones(expected, cleaned)
    denominator = max(len(expected), len(cleaned), 1)
    score = round(max(0.0, (1.0 - total_cost / denominator) * 100), 1)

    hard_errors = any(
        op["type"] in ("substitution", "omission", "addition")
        for op in operations
    )
    if not hard_errors and score >= 90:
        status = "LIKELY_MATCH"
    elif score >= 75:
        status = "GOOD_EFFORT"
    else:
        status = "POSSIBLE_DIFFERENCE"

    return {
        "score": score,
        "status": status,
        "operations": operations,
        "actual_used": cleaned,
        "ignored_prefix_phones": removed_prefix,
        "ignored_suffix_phones": removed_suffix,
    }

# ------------------------- CHILD-FRIENDLY RESULT -------------------------

def make_feedback(word, result):
    if result["score"] is None:
        return "I couldn't hear that clearly. Let's try one more time."

    errors = [op for op in result["operations"] if op["type"] not in ("match", "close_match")]
    close_sounds = [op for op in result["operations"] if op["type"] == "close_match"]

    if not errors and not close_sounds:
        return f"Great effort! The sounds in {word} matched the practice word."
    if not errors and close_sounds:
        return f"Well done! You said {word}. That vowel sound was close. Let's keep practising!"

    first = errors[0]
    if first["type"] == "substitution":
        return (
            f"Good try! Let's practise the /{first['expected']}/ sound "
            f"in {word} together."
        )
    if first["type"] == "omission":
        return (
            f"Good try! Let's practise adding the /{first['expected']}/ "
            f"sound in {word}."
        )
    return (
        f"Good try! Let's practise saying {word} without the extra "
        f"/{first['actual']}/ sound."
    )

def print_result(word, expected_ipa, expected, actual, result):
    print("\n" + "=" * 44)
    print("          voAIce SPEECH BUDDY")
    print("=" * 44)
    print(f"Target word: {word}")
    print("\nEXPECTED SOUNDS:")
    print("  " + "  ".join(f"/{p}/" for p in expected))
    print("\nSOUNDS I HEARD (target-word part):")
    actual_to_show = result.get("actual_used", actual)
    if actual_to_show:
        print("  " + "  ".join(f"/{p}/" for p in actual_to_show))
    else:
        print("  [UNCLEAR]")
    ignored_count = result.get("ignored_prefix_phones", 0) + result.get("ignored_suffix_phones", 0)
    if ignored_count:
        print(f"  (Ignored {ignored_count} recognised filler sound(s) at the beginning/end.)")
    print("\nSOUND CHECK:")
    if result["score"] is None:
        print("  Unable to compare the sounds.")
    else:
        for op in result["operations"]:
            if op["type"] == "match":
                print(f"  /{op['expected']}/  ->  /{op['actual']}/ : MATCH")
            elif op["type"] == "close_match":
                print(
                    f"  /{op['expected']}/  ->  /{op['actual']}/ : "
                    f"CLOSE VOWEL SOUND ({int(SIMILAR_VOWEL_CREDIT * 100)}% credit)"
                )
            elif op["type"] == "substitution":
                print(
                    f"  /{op['expected']}/  ->  /{op['actual']}/ : "
                    "POSSIBLE SUBSTITUTION"
                )
            elif op["type"] == "omission":
                print(f"  /{op['expected']}/ : POSSIBLE OMISSION")
            elif op["type"] == "addition":
                print(f"  /{op['actual']}/ : POSSIBLE ADDITION")
    if result["score"] is None:
        print("\nPRACTICE SCORE: Unable to assess")
    else:
        print(f"\nPRACTICE SCORE: {result['score']:.1f}%")
    print("\nFEEDBACK:")
    print("  " + make_feedback(word, result))
    print(f"\nSTATUS: {result['status']}")
    print("=" * 44)
# ------------------------- PRACTICE SESSION -------------------------

def practise_words(words, model, tokenizer, extractor, device):
    """Practise every word in the CSV; there are no levels."""
    practice_words = list(words)
    random.shuffle(practice_words)

    print("\nStarting voAIce word practice.")
    print("Press Enter when ready for each word. During recording, press Enter again to stop.")
    print("Type q at the word prompt to stop the session.")
    print("If the child repeats a word, the recording splitter selects the final speech part after a clear pause.")
    print("Recognised filler words (for example, um/uh/eh) are ignored only at the start or end.")
    print("TTS is not included; your teammate can connect it separately.")

    session_results = []
    for index, word in enumerate(practice_words, start=1):
        command = input(
            f"\nWord {index}/{len(practice_words)} — {word} (Enter/q): "
        ).strip().lower()
        if command == "q":
            break

        try:
            expected_candidates = make_expected_pronunciations(word, tokenizer)
        except Exception as exc:
            print(f"\nExpected pronunciation error for {word!r}:")
            print(f"  {exc}")
            print("The word was skipped. Check spelling, CMUdict, and the phone mapping.")
            continue

        print(f"Found {len(expected_candidates)} CMUdict pronunciation(s).")
        final_result = None

        for attempt in range(1, 3):
            print(f"\nAttempt {attempt} of 2")
            audio = record_one_attempt()
            if audio is not None:
                audio = select_last_utterance(audio)
                try:
                    actual_phones = detect_phonemes(
                        audio, model, tokenizer, extractor, device
                    )
                except Exception as exc:
                    print(f"Model decoding error: {type(exc).__name__}: {exc}")
                    actual_phones = []
            else:
                actual_phones = []

            comparisons = [
                (candidate, assess(candidate["phones"], actual_phones, FILLER_PHONE_SEQUENCES))
                for candidate in expected_candidates
            ]
            usable = [item for item in comparisons if item[1]["score"] is not None]
            if usable:
                selected_candidate, result = max(usable, key=lambda item: item[1]["score"])
            else:
                selected_candidate = expected_candidates[0]
                result = assess(selected_candidate["phones"], actual_phones, FILLER_PHONE_SEQUENCES)

            print(f"CMUdict ARPAbet: {selected_candidate['arpabet']}")
            print_result(
                word, selected_candidate["ipa"], selected_candidate["phones"],
                actual_phones, result
            )
            final_result = {
                "word": word,
                "score": result["score"],
                "status": result["status"],
                "attempts": attempt,
            }

            if result["status"] == "LIKELY_MATCH":
                break
            if attempt == 1:
                input("\nPress Enter when you are ready to try again...")

        if final_result:
            session_results.append(final_result)

    print("\n" + "=" * 44)
    print("WORD PRACTICE SESSION SUMMARY")
    print("=" * 44)
    if not session_results:
        print("No words were assessed.")
        return

    assessed = [r for r in session_results if r["score"] is not None]
    print(f"Words completed: {len(session_results)}")
    print(f"Unable to assess: {len(session_results) - len(assessed)}")
    if assessed:
        average = float(np.mean([r["score"] for r in assessed]))
        print(f"Average practice score: {average:.1f}%")
    else:
        print("Average practice score: unavailable")

    print("\nIndividual results:")
    for i, item in enumerate(session_results, start=1):
        score = f"{item['score']:.1f}%" if item["score"] is not None else "N/A"
        print(
            f"{i}. {item['word']} | {score} | {item['status']} "
            f"| Attempts: {item['attempts']}"
        )
    print("\nSession completed. Audio was not saved.")


# ------------------------- READ OUT LOUD: SENTENCE PRACTICE -------------------------

def split_sentence_words(sentence):
    """Keep simple apostrophe words; remove surrounding punctuation."""
    return [
        cleaned.lower()
        for raw in sentence.split()
        if (cleaned := re.sub(r"^[^\w']+|[^\w']+$", "", raw)).strip()
    ]


def build_expected_sentence(sentence, tokenizer):
    """
    Convert each sentence word to its expected phonemes and retain word boundaries.
    The first CMUdict pronunciation is used for each word.
    """
    words = split_sentence_words(sentence)
    if not words:
        raise ValueError("The sentence does not contain any readable words.")

    expected_phones = []
    word_spans = []
    word_pronunciations = []

    for word in words:
        candidates = make_expected_pronunciations(word, tokenizer)
        selected = candidates[0]
        start = len(expected_phones)
        expected_phones.extend(selected["phones"])
        end = len(expected_phones)
        word_spans.append((start, end))
        word_pronunciations.append({
            "word": word,
            "ipa": selected["ipa"],
            "arpabet": selected["arpabet"],
            "phones": selected["phones"],
        })

    return words, expected_phones, word_spans, word_pronunciations


def assess_sentence(expected, actual, word_spans, words, filler_patterns=None):
    """Score the complete sentence and calculate a score for each aligned word."""
    if not expected or not actual:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "actual_used": [],
            "word_results": [
                {"word": word, "score": None, "status": "UNABLE_TO_ASSESS"}
                for word in words
            ],
        }

    cleaned, removed_prefix, removed_suffix = strip_edge_fillers(
        actual, expected, filler_patterns or []
    )
    if not cleaned:
        return {
            "score": None,
            "status": "UNABLE_TO_ASSESS",
            "operations": [],
            "actual_used": [],
            "word_results": [
                {"word": word, "score": None, "status": "UNABLE_TO_ASSESS"}
                for word in words
            ],
        }

    total_cost, operations = align_phones(expected, cleaned)
    denominator = max(len(expected), len(cleaned), 1)
    overall_score = round(max(0.0, (1.0 - total_cost / denominator) * 100), 1)

    # Map each alignment operation to the word containing its expected phone.
    per_word_ops = [[] for _ in words]
    for op in operations:
        expected_index = op.get("expected_index", 0)
        word_index = 0
        for idx, (start, end) in enumerate(word_spans):
            if start <= expected_index < end:
                word_index = idx
                break
            if expected_index >= end:
                word_index = min(idx + 1, len(words) - 1)
        per_word_ops[word_index].append(op)

    word_results = []
    for word, (start, end), word_ops in zip(words, word_spans, per_word_ops):
        expected_count = max(0, end - start)
        actual_count = sum(1 for op in word_ops if op["actual"] is not None)
        cost = sum(
            0.5 if op["type"] == "close_match"
            else 0.0 if op["type"] == "match"
            else 1.0
            for op in word_ops
        )
        word_denominator = max(expected_count, actual_count, 1)
        word_score = round(max(0.0, (1.0 - cost / word_denominator) * 100), 1)
        hard_errors = any(
            op["type"] in ("substitution", "omission", "addition")
            for op in word_ops
        )
        if not hard_errors and word_score >= 90:
            status = "LIKELY_MATCH"
        elif word_score >= 75:
            status = "GOOD_EFFORT"
        else:
            status = "POSSIBLE_DIFFERENCE"

        word_results.append({
            "word": word,
            "score": word_score,
            "status": status,
            "operations": word_ops,
        })

    hard_errors = any(
        op["type"] in ("substitution", "omission", "addition")
        for op in operations
    )
    if not hard_errors and overall_score >= 90:
        overall_status = "LIKELY_MATCH"
    elif overall_score >= 75:
        overall_status = "GOOD_EFFORT"
    else:
        overall_status = "POSSIBLE_DIFFERENCE"

    return {
        "score": overall_score,
        "status": overall_status,
        "operations": operations,
        "actual_used": cleaned,
        "ignored_prefix_phones": removed_prefix,
        "ignored_suffix_phones": removed_suffix,
        "word_results": word_results,
    }


def practise_sentences(sentences, model, tokenizer, extractor, device):
    """Read Out Loud mode: record a complete sentence and report both score levels."""
    practice_sentences = list(sentences)
    random.shuffle(practice_sentences)

    print("\nStarting voAIce Read Out Loud Studio.")
    print("Read the COMPLETE sentence shown on screen.")
    print("Press Enter during recording to stop, or wait for automatic silence detection.")
    print("The sentence recording is kept whole; it is NOT split to the last word.")
    print("TTS is not included; connect your teammate's TTS separately.")

    session_results = []
    for index, sentence in enumerate(practice_sentences, start=1):
        command = input(
            f"\nSentence {index}/{len(practice_sentences)} — {sentence}\n(Enter/q): "
        ).strip().lower()
        if command == "q":
            break

        try:
            words, expected, spans, pronunciations = build_expected_sentence(
                sentence, tokenizer
            )
        except Exception as exc:
            print(f"\nExpected sentence pronunciation error: {exc}")
            print("This sentence was skipped. Check its spelling and CMUdict coverage.")
            continue

        print(f"Prepared pronunciation for {len(words)} words.")
        print("EXPECTED WORD PRONUNCIATIONS:")
        for pronunciation in pronunciations:
            print(
                f"  {pronunciation['word']}: "
                + " ".join(f"/{phone}/" for phone in pronunciation["phones"])
            )
        final_result = None

        for attempt in range(1, 3):
            print(f"\nAttempt {attempt} of 2")
            audio = record_one_attempt(
                max_record_seconds=30.0,
                silence_seconds=3.0,
                prompt_label="complete sentence",
            )

            if audio is not None:
                # IMPORTANT: Do not call select_last_utterance() in sentence mode.
                try:
                    actual_phones = detect_phonemes(
                        audio, model, tokenizer, extractor, device
                    )
                except Exception as exc:
                    print(f"Model decoding error: {type(exc).__name__}: {exc}")
                    actual_phones = []
            else:
                actual_phones = []

            result = assess_sentence(
                expected, actual_phones, spans, words, FILLER_PHONE_SEQUENCES
            )

            print("\n" + "=" * 52)
            print("             voAIce READ OUT LOUD")
            print("=" * 52)
            print(f"Target sentence: {sentence}")
            print("\nEXPECTED PHONEMES:")
            print("  " + " ".join(f"/{phone}/" for phone in expected))
            print("\nDETECTED PHONEMES:")
            print("  " + (" ".join(f"/{phone}/" for phone in result["actual_used"])
                           if result["actual_used"] else "[UNCLEAR]"))

            if result["score"] is None:
                print("\nOVERALL SENTENCE SCORE: Unable to assess")
            else:
                print(f"\nOVERALL SENTENCE SCORE: {result['score']:.1f}%")
            print(f"OVERALL STATUS: {result['status']}")

            print("\nWORD-BY-WORD RESULTS:")
            for word_result in result["word_results"]:
                score = (
                    f"{word_result['score']:.1f}%"
                    if word_result["score"] is not None else "Unable to assess"
                )
                print(
                    f"  {word_result['word']}: {score} "
                    f"({word_result['status']})"
                )

            article_a_results = [
                item for item in result["word_results"]
                if item["word"].lower() == "a"
            ]
            if any(
                item["score"] is None or item["score"] < 75
                for item in article_a_results
            ):
                print(
                    "\nNOTE: The word 'a' is usually very short and unstressed "
                    "(/ə/). Wav2Vec2 may miss it in connected speech. "
                    "Please check the recording before treating this as a child error."
                )

            if result["score"] is None:
                print("\nFEEDBACK: I couldn't hear the sentence clearly. Let's try again.")
            elif result["status"] == "LIKELY_MATCH":
                print("\nFEEDBACK: Wonderful reading! You did a great job!")
            else:
                needs_practice = [
                    item["word"] for item in result["word_results"]
                    if item["score"] is not None and item["score"] < 75
                ]
                if needs_practice:
                    print(
                        "\nFEEDBACK: Good effort! Let's practise these words: "
                        + ", ".join(needs_practice)
                    )
                else:
                    print("\nFEEDBACK: Good effort! Let's read the sentence once more.")

            print("=" * 52)
            final_result = {
                "sentence": sentence,
                "score": result["score"],
                "status": result["status"],
                "attempts": attempt,
                "word_results": result["word_results"],
            }

            if result["status"] == "LIKELY_MATCH":
                break
            if attempt == 1:
                input("\nPress Enter when you are ready to read it again...")

        if final_result:
            session_results.append(final_result)

    print("\n" + "=" * 52)
    print("READ OUT LOUD SESSION SUMMARY")
    print("=" * 52)
    if not session_results:
        print("No sentences were assessed.")
        return

    assessed = [item for item in session_results if item["score"] is not None]
    print(f"Sentences completed: {len(session_results)}")
    print(f"Unable to assess: {len(session_results) - len(assessed)}")
    if assessed:
        average = float(np.mean([item["score"] for item in assessed]))
        print(f"Average sentence practice score: {average:.1f}%")
    else:
        print("Average sentence practice score: unavailable")

    for idx, item in enumerate(session_results, start=1):
        score = f"{item['score']:.1f}%" if item["score"] is not None else "N/A"
        print(f"{idx}. {item['sentence']} | {score} | {item['status']}")
    print("\nSession completed. Audio was not saved.")


# ------------------------- STARTUP CHECK -------------------------

def check_cmudict():
    """Check that CMUdict is installed and contains the sample words."""
    try:
        entries = cmudict.dict()
        for sample in ("rabbit", "apple"):
            if sample not in entries:
                raise RuntimeError(f"CMUdict test word '{sample}' was not found.")
        print("CMU Pronouncing Dictionary is ready.")
        print("Example: rabbit -> " + " ".join(entries["rabbit"][0]))
        return True
    except Exception as exc:
        print("\nERROR: CMUdict is not ready.")
        print(str(exc))
        print("Install it with: python -m pip install cmudict")
        return False
# ------------------------- MAIN -------------------------

def main():
    if not check_cmudict():
        return

    print("\n======================================")
    print("          voAIce SPEECH BUDDY")
    print("======================================")
    print("1. Tap & Speak (Flashcard)")
    print("2. Read Out Loud (Sentence)")
    mode = input("Choose game mode (1/2): ").strip()

    if mode == "1":
        try:
            content = load_words()
        except Exception as exc:
            print(f"Could not load word list: {exc}")
            return
    elif mode == "2":
        try:
            content = load_sentences()
        except Exception as exc:
            print(f"Could not load sentence list: {exc}")
            return
    else:
        print("Invalid selection. Please choose 1 or 2.")
        return

    try:
        model, tokenizer, extractor, device = load_model()
        global FILLER_PHONE_SEQUENCES
        FILLER_PHONE_SEQUENCES = build_filler_phone_sequences(tokenizer)
        print(f"Loaded {len(FILLER_PHONE_SEQUENCES)} recognised filler pattern(s).")
    except Exception as exc:
        print(f"Could not load model: {type(exc).__name__}: {exc}")
        print("Check internet access and your installed package versions.")
        return

    print("\nvoAIce Speech Buddy")
    print(f"Loaded {len(content)} {'words' if mode == '1' else 'sentences'}.")
    print("Audio is processed locally and is not saved or uploaded.")
    try:
        if mode == "1":
            practise_words(content, model, tokenizer, extractor, device)
        else:
            practise_sentences(content, model, tokenizer, extractor, device)
    except KeyboardInterrupt:
        print("\nPractice stopped.")

if __name__ == "__main__":
    main()
