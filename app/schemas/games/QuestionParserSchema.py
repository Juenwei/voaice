from pydantic import BaseModel, Field, AliasChoices, ConfigDict

# This class is to handle Parsing the JSONB from database table "ref_game" .question 
# This Schemea is for Backend to Backend ,no request send from front end, but question is JSON type, it still need a conversstion to py class.

# Storec each phonems of data that extracted from ContentWordPhoneme with matched data from Phonemes
# Point Model : ContentWordPhoneme, Phoneme 
# table : "contentword_phoneme" & "phonemes"
class ExtractedPhonemeItem(BaseModel):
    phoneme_id : int | None = None 
    phoneme_seq_order : int = Field(..., gt = 0)
    phoneme_value : str = Field(..., max_length= 20)
    phoneme_position : int = Field(
        ...,
        validation_alias=AliasChoices("position", "phoneme_position"),
        lt= 4)
    is_vowel : bool = Field()
    model_config = ConfigDict(populate_by_name=True)

# Store each words of data that extracted from ContentsWord
# Point Model : ContentsWord
class ExtractedWordItem(BaseModel): 
    word : str = Field(..., max_length=30)
    syllabus : list[str] = Field(default_factory=list)
    phonemes : list[ExtractedPhonemeItem]

# Store Each Level of data that extracted from GameContent
# Point Model : GameContent
class ExtractedLevelItem(BaseModel) : 
    sentence : str = Field(..., max_length=200)
    img_url : str = Field(..., max_length=400)
    video_url : str | None = Field(default=None, max_length=400)
    words: list[ExtractedWordItem]


# specifically hanlde the extracted value from Questions
# Point Model : RefGame (RefGame.questions)
class RefQuestionPayload(BaseModel):
    ref_category_id : int = 1
    levels : list[ExtractedLevelItem]

