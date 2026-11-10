# import os
# from dotenv import load_dotenv
# from langchain_google_genai import ChatGoogleGenerativeAI
# from langchain_core.prompts import ChatPromptTemplate
# from langchain_core.output_parsers import StrOutputParser
# from fastapi import HTTPException, status
# from sqlalchemy import select
# from sqlalchemy.orm import Session

# from app.models.RefCategoryModel import RefCategory
# from app.models.RefGameModel import RefGame
# from app.models.games import GameModel
# from app.services.SentenceService import SentenceService
# from app.schemas.games import SentenceFormatResponse

# load_dotenv()

# def get_llm():
#     api_key = os.getenv("GEMINI_API_KEY")
#     if not api_key:
#         raise ValueError("GEMINI_API_KEY was not found. Please check your voaice-server/.env file.")
#     return ChatGoogleGenerativeAI(
#         model="gemini-3.5-flash-lite", 
#         api_key=api_key,
#     )

# class WordGeneratedService:

#     @staticmethod
#     def create_words_for_child(
#         game_id: int,
#         category_id: int,
#         child_id: int,
#         db: Session,
#     ) -> list[SentenceFormatResponse]:

#         selected_game = db.scalar(
#             select(RefGame).where(RefGame.id == game_id)
#         )
#         if selected_game is None:
#             raise HTTPException(
#                 status_code=status.HTTP_404_NOT_FOUND,
#                 detail=f"Game {game_id} was not found",
#             )

#         selected_category = db.scalar(
#             select(RefCategory).where(RefCategory.id == category_id)
#         )
#         if selected_category is None or not selected_category.name:
#             raise HTTPException(
#                 status_code=status.HTTP_404_NOT_FOUND,
#                 detail=f"Category {category_id} was not found",
#             )

#         game_name = selected_game.name.strip().lower()
#         category_name = selected_category.name.strip()
#         if game_name not in {"flashcard", "reading"}:
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail=f"Unsupported game: {selected_game.name}",
#             )

#         #-- Get required info from db
#         # completed_words =  "Cat, Dog, Fish, Bird, Frog, Duck, Goose, Horse, Sheep, Goat, Pig, Cow, Mouse, Rat, Bear, Fox, Wolf, Deer, Moose, Snake, Whale, Shark, Seal, Crab, Shrimp, Squid, Clam, Ant, Bee, Rabbit"
#         completed_words = ""
#         avg_attempts = 1
#         avg_substituition = 10
#         avg_omission = 10
#         avg_distortion = 10
#         avg_addition = 10 
#         syllable = 1 if game_name == "flashcard" else 2

#         # stmt = (
#         #     select(
#         #         GameModel.GameCompletion,
#         #         GameModel.GameContent.img_url,
#         #         GameModel.GameContent.video_url,
#         #         GameModel.GameContent.sentence,
#         #         GameModel.GameContent.tried_attempts,
#         #         GameModel.ContentsWord.syllabus,
#         #         GameModel.ContentWordPhoneme.phoneme_seq_order,
#         #         GameModel.Phoneme.phoneme_position,
#         #         GameModel.Phoneme.phoneme_value
#         #     )
#         #     .join(GameModel.GameCompletion.progress)
#         #     .join(GameModel.GameProgress.game)
#         #     .join(GameModel.Game.child)
#         #     .outerjoin(GameModel.GameProgress.contents)
#         #     .join(GameModel.GameContent.words)
#         #     .join(GameModel.ContentsWord.phonemes)
#         #     .join(GameModel.ContentWordPhoneme.phoneme)
#         #     .where(
#         #         GameModel.GameProgress.status == "completed",
#         #         GameModel.Child.id == child_id
#         #     )
#         # )

#         # results = db.execute(stmt).all()

#         # #-- retrieve the input
#         # totalAttempts = 0
#         # word_list = []

#         # min_syllable = 2
#         # max_syllable = 1

#         # for row in results:
#         #     completion = row[0]

#         #     #
#         #     avg_substituition = completion.avg_substituition if completion else -1
#         #     avg_omission = completion.avg_omission if completion else -1
#         #     avg_distortion = completion.avg_distortion if completion else -1
#         #     avg_addition = completion.avg_addition if completion else -1

#         #     word_list.append(row.sentence)

#         #     #-- Calculate syllable min and max
#         #     syllable_count = len(row.syllabus.strip().split(","))
#         #     min_syllable = syllable_count if syllable_count < min_syllable else min_syllable
#         #     max_syllable = syllable_count if syllable_count > max_syllable else max_syllable

#         #     print(completion.id)
#         #     print(completion.score)
#         #     print(row.img_url)
#         #     print(row.video_url)
#         #     print(row.sentence)
#             # print(row.syllabus)
#         #     print(row.phoneme_value)


            
#             # totalAttempts += row.tried_attempts

#         # calculate avg attempts
#         # avg_attempts = totalAttempts / len(results) if results else 0

#         # completed words/sentences
#         # completed_words = ", ".join(word_list)



#         #-- Check to generate words or sentences
#         generateType = ""
#         if game_name == "flashcard":
#             generateType = "words"
#         elif game_name == "reading":
#             generateType = "sentences"


#         #-- Generate words/sentences
#         prompt = ChatPromptTemplate.from_messages([
#             (
#                 "system",
#                 """
#                     You are a helpful speech therapist assistant for kids 4 to 6 years old.
#                     Generate 10 {generate_type} in an array with comma-separated for {category} according to this child performance.
#                     No additional explanation needed. Don't repeat these words: {completed_words}
#                 """
#             ),
#             (
#                 "human",
#                 "{input}"
#             ),
#         ])

#         chain = prompt | get_llm() | StrOutputParser()

#         ai_msg = chain.invoke({
#             "generate_type": generateType,
#             "category": category_name,
#             "completed_words": completed_words,
#             "input": """
#                     Based on latest 30 {generatedType} exercises,
#                     1- Average attempts for each words: {avg_attempts}
#                     2- Average substituition: {avg_substituition}%
#                     3- Average omission: {avg_omission}%
#                     4- Average distortion: {avg_distortion}%
#                     5- Average addition: {avg_addition}}%
#                     6- Syllable exercise: {syllable} syllable
#             """,
            
#         })

#         #-- Convert the words following Juen's format
#         word_format = []

#         ai_list = ai_msg.split(",")
#         for ai in ai_list:
#             new_format = SentenceService.generate_sentence_format(ai, db)
#             word_format.append(new_format)

#         #-- return ai_msg
#         return word_format
