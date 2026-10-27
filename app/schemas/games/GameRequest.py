from pydantic import BaseModel, Field

class GameStartRequest(BaseModel):
    ref_game_id : int = Field(..., description="ID of the use game template for this game session")
    # child_id : int = Field(..., description="ID of the owner creating this game session")
    ref_category : int = Field(..., description="ID of the category of game mode will be used for this game session")