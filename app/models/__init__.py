from app.models.RefCategoryModel import RefCategory
from app.models.RefGameModel import RefGame
from app.models.task import Task

# To define table structure in Python. 
# The table won't appear in PostgreSQL until you apply a migration.

__all__ = ["RefCategory", "RefGame", "Task"]