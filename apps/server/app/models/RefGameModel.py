from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import DateTime, JSON, String, func, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.games.GameModel import Game


class RefGame(Base):
    __tablename__ = "ref_game"

    id: Mapped[int] = mapped_column(primary_key=True)

    name: Mapped[str] = mapped_column(
        String(),
        nullable=False,
    )

    description: Mapped[str | None] = mapped_column(
        String(),
        nullable=True,
    )

    questions: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=True,
    )

    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        "created_at",
        DateTime(timezone=True),
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        "updated_at",
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    games: Mapped[list["Game"]] = relationship("Game", back_populates="ref_game")
