from app.database import Base

from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import (Integer, String, DateTime)
from sqlalchemy import func
from sqlalchemy.dialects.postgresql import JSONB

from typing import TYPE_CHECKING, Any
from datetime import datetime

if TYPE_CHECKING:
    from app.models.games.GameModel import Game


class RefCategory(Base):
    __tablename__ = "ref_category"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(String(200), nullable=True)
    # created_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp()
    # )
    # updated_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    # )

    # Relationships
    games: Mapped[list["Game"]] = relationship("Game", back_populates="category")


class RefGame(Base):
    __tablename__ = "ref_game"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(String(200), nullable=True)
    questions: Mapped[dict[str, Any] | list[Any]] = mapped_column(JSONB, nullable=False)
    # created_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp()
    # )
    # updated_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    # )

    # Relationships
    games: Mapped[list["Game"]] = relationship("Game", back_populates="ref_game")
