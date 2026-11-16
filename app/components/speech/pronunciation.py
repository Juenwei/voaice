
import re
import cmudict


# =========================================================
# ARPABET TO IPA MAPPING
# =========================================================

ARPABET_TO_IPA = {
    "AA": ["ɑ"],
    "AE": ["æ"],
    "AH": ["ə", "ʌ"],
    "AO": ["ɔ"],
    "AW": ["aʊ"],
    "AY": ["aɪ"],
    "B": ["b"],
    "CH": ["tʃ"],
    "D": ["d"],
    "DH": ["ð"],
    "EH": ["ɛ"],
    "ER": ["ɝ", "ɚ", "ɜ˞", "ɜː", "ɜ", "əɹ"],
    "EY": ["eɪ"],
    "F": ["f"],
    "G": ["ɡ", "g"],
    "HH": ["h"],
    "IH": ["ɪ"],
    "IY": ["i"],
    "JH": ["dʒ"],
    "K": ["k"],
    "L": ["l"],
    "M": ["m"],
    "N": ["n"],
    "NG": ["ŋ"],
    "OW": ["oʊ"],
    "OY": ["ɔɪ"],
    "P": ["p"],
    "R": ["ɹ", "r"],
    "S": ["s"],
    "SH": ["ʃ"],
    "T": ["t"],
    "TH": ["θ"],
    "UH": ["ʊ"],
    "UW": ["u"],
    "V": ["v"],
    "W": ["w"],
    "Y": ["j"],
    "Z": ["z"],
    "ZH": ["ʒ"],
}


# =========================================================
# TOKENIZER VALIDATION
# =========================================================

def tokenizer_supports_phone(phone: str, tokenizer) -> bool:
    """
    Check whether a phoneme exists in the model tokenizer.
    """

    vocab = tokenizer.get_vocab()

    if phone not in vocab:
        return False

    phone_id = tokenizer.convert_tokens_to_ids(phone)

    if tokenizer.unk_token_id is not None:
        if phone_id == tokenizer.unk_token_id:
            return False

    return True


def choose_ipa_phone(arpabet_phone: str, tokenizer):
    """
    Convert one ARPABET phoneme into an IPA phoneme
    supported by the Wav2Vec2 tokenizer.
    """

    # Remove ARPABET stress markers, e.g. AH0 -> AH
    match = re.match(r"^([A-Z]+)([0-2])?$", arpabet_phone)

    if not match:
        return None

    base_phone = match.group(1)
    stress = match.group(2)

    candidates = ARPABET_TO_IPA.get(base_phone, [])

    # AH0 is usually represented by schwa.
    # Stressed AH is usually represented by /ʌ/.
    if base_phone == "AH":
        if stress == "0":
            candidates = ["ə", "ʌ"]
        else:
            candidates = ["ʌ", "ə"]

    for candidate in candidates:
        if tokenizer_supports_phone(candidate, tokenizer):
            return candidate

    return None


# =========================================================
# CMUDICT CONVERSION
# =========================================================

def cmu_arpabet_to_ipa(pronunciation, tokenizer):
    """
    Convert a CMUdict pronunciation into IPA phonemes.

    Example:
        ['B', 'UH1', 'K']
        -> ['b', 'ʊ', 'k']
    """

    ipa_phones = []

    for arpabet_phone in pronunciation:
        ipa_phone = choose_ipa_phone(arpabet_phone, tokenizer)

        if ipa_phone is None:
            return None

        ipa_phones.append(ipa_phone)

    return ipa_phones


# =========================================================
# GET EXPECTED PRONUNCIATIONS
# =========================================================

def make_expected_pronunciations(word: str, tokenizer):
    """
    Get all available CMUdict pronunciations for a word.

    Returns a list of IPA pronunciation candidates.

    Example:
        book -> [
            ['b', 'ʊ', 'k']
        ]
    """

    word = word.strip().lower()
    word = re.sub(r"[^a-z']", "", word)

    if not word:
        return []

    dictionary = cmudict.dict()
    pronunciations = dictionary.get(word)

    if not pronunciations:
        return []

    expected_candidates = []

    for pronunciation in pronunciations:
        ipa = cmu_arpabet_to_ipa(pronunciation, tokenizer)

        if ipa and ipa not in expected_candidates:
            expected_candidates.append(ipa)

    return expected_candidates
