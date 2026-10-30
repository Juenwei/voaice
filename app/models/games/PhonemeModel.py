from app.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import (Integer, String, SmallInteger ,Boolean)
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.games.GameContentModel import ContentWordPhoneme

class Phoneme(Base):
    __tablename__ = "phonemes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    phoneme_value: Mapped[str] = mapped_column(String(10), nullable=False)
    phoneme_position: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    is_vowel: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)

    # Relationships
    word_links: Mapped[list["ContentWordPhoneme"]] = relationship(
        "ContentWordPhoneme", back_populates="phoneme"
    )