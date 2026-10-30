from enum import StrEnum

class GameContentStatus(StrEnum):
    INCOMPLETE = "incomplete"
    SKIPPED = "skipped"
    COMPLETED = "completed"

class GameProgressStatus(StrEnum):
    INCOMPLETE = "incomplete"
    COMPLETED = "completed"