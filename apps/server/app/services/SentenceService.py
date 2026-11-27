import pyphen

from espyak import G2P
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.games import PhonemeModel
from app.schemas.games import SentenceFormatResponse

dic = pyphen.Pyphen(lang='en_US')

# Initialize only once
g2p = G2P("en-us")

class SentenceService:

    @staticmethod
    def generate_sentence_format(
        sentence: str,
        db: Session,
    ) -> SentenceFormatResponse:
        """Generate JSON Format response for games. It can be for lis of generated words or generated sentences"""

        
        #-- format
        # sntc = {
        #     sentence: sentence,
        #     img_url: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80",
        #     video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        #     words: [
        #         {
        #             word: "apple",
        #             syllabus: [],
        #             phonemes: [
        #                 { 
        #                     "phoneme_seq_order": 1,
        #                     "phoneme_value": "æ",
        #                     "phoneme_position": 0,
        #                     "is_vowel": true
        #                 },
        #             ]
        #         }
        #     ]
        # }

        wordList = [];
        words = sentence.split();

        for w in words:
            syllableList = dic.inserted(w).split('-')
            phonemeList = []

            phonemeBreakdown = g2p.phonemize(w, separator="-")
            splitPhoneme = phonemeBreakdown.split("-")

            for index, p in enumerate(splitPhoneme):
                #-- remove phoneme stress markers or length markers or similar
                #--- Stress markers
                #---- (') Aposthrophe
                #---- (ˈ) Primary stress
                #---- (ˌ) Secondary stress
                #--- Lengthy markers
                #---- (:) Colon
                #---- (ː) Long vowel
                newp = p.replace("ˈ", "").replace("ˌ", "").replace("ː", "").replace("ː", "")

                #-- search from phoneme table
                stmt = select(PhonemeModel.Phoneme).where(
                    PhonemeModel.Phoneme.phoneme_value == newp
                )

                result = db.execute(stmt).scalars().first()
                print(f"Search {p} >>> newp {newp} >>> result {result}")

                # isVowel = SentenceService.check_vowel(p)

                phoneme = {
                    "phoneme_seq_order": index + 1,
                    "phoneme_value": newp,
                    "phoneme_position": result.phoneme_position if result else -1,
                    "is_vowel": result.is_vowel if result else False
                }

                phonemeList.append(phoneme)
            
            wordDetails = {
                "word": w,
                "syllabus": syllableList,
                "phonemes": phonemeList
            }

            wordList.append(wordDetails)

        sentenceFormat = {
            "sentence": sentence,
            "img_url": "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80",
            "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
            "words": wordList
        } 

        return SentenceFormatResponse.model_validate(sentenceFormat)

    @staticmethod
    def check_vowel(phoneme: str) -> bool:
        
        VOWELS = [
            "i", "ɪ", "e", "ɛ", "æ",
            "ɑ", "ɒ", "ɔ", "ʊ", "u",
            "ʌ", "ə", "ɜ", "ɚ", "ɝ",
            "eɪ", "aɪ", "ɔɪ", "aʊ", "oʊ"
        ]

        return phoneme in VOWELS
        