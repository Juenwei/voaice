from app.database import Base
from sqlalchemy.orm import Mapped,mapped_column, relationship
from sqlalchemy import (Index, Integer, ForeignKey, DateTime, String, Numeric)
from sqlalchemy import func
from datetime import datetime, timezone

from typing import TYPE_CHECKING


if TYPE_CHECKING:
    from app.models import RefGame, RefCategory
    from app.models.RefGameModel import RefGame
    from app.models.RefCategoryModel import RefCategory
    from app.models.games.GameContentModel import GameContent

class Game(Base):
    __tablename__ = "game"
    __table_args__ = (
        Index("idx_game_ref_game_id", "ref_game_id"),
        Index("idx_game_ref_category_id", "ref_category_id"),
        Index("idx_game_child_id", "child_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    child_id: Mapped[int] = mapped_column(Integer, nullable=False)
    ref_game_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("ref_game.id", ondelete="RESTRICT"), nullable=True
    )
    ref_category_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("ref_category.id", ondelete="RESTRICT"), nullable=True
    )
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    )

    # Relationships
    ref_game: Mapped["RefGame | None"] = relationship(
        "RefGame",
        back_populates="games",
    )
    category: Mapped["RefCategory | None"] = relationship(
        "RefCategory",
        back_populates="games",
    )
    progress: Mapped["GameProgress | None"] = relationship(
        "GameProgress",
        back_populates="game",
        uselist=False,
        cascade="all, delete-orphan",
    )


class GameProgress(Base):
    __tablename__ = "game_progresses"
    __table_args__ = (
        Index("idx_game_progresses_game_id", "game_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    game_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("game.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    game_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    # created_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp()
    # )
    # updated_at: Mapped[datetime | None] = mapped_column(
    #     DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    # )

    # Relationships
    game: Mapped["Game"] = relationship("Game", back_populates="progress")
    completion: Mapped["GameCompletion | None"] = relationship(
        "GameCompletion",
        back_populates="progress",
        uselist=False,
        cascade="all, delete-orphan",
    )
    contents: Mapped[list["GameContent"]] = relationship(
        "GameContent",
        back_populates="progress",
        cascade="all, delete-orphan",
    )


class GameCompletion(Base):
    __tablename__ = "game_completions"
    __table_args__ = (
        Index("idx_game_completions_progress_id", "game_progress_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    game_progress_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("game_progresses.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    ovr_substitution: Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    ovr_omission: Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    ovr_distortion: Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    ovr_addition: Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    ovr_score: Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    avg_tried_attempt : Mapped[float | None] = mapped_column(
        Numeric(5,2 ,asdecimal=False), default=float("0"), server_default="0"
    )
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp()
    )

    # Relationships
    progress: Mapped["GameProgress"] = relationship("GameProgress", back_populates="completion")