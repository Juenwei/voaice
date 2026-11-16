from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.games.GameModel import Game


class RefCategory(Base):
    __tablename__ = "ref_category"

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    name: Mapped[str] = mapped_column(
        String(),
        nullable=True,
    )

    description: Mapped[str | None] = mapped_column(
        String(),
        nullable=True,
    )

    img_url : Mapped[str | None] = mapped_column(        
        String(),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        "created_at",
        DateTime(timezone=True),
        server_default=func.now(),
        deferred=True,
    )

    updated_at: Mapped[datetime] = mapped_column(
        "updated_at",
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        deferred=True,
    )

    games: Mapped[list["Game"]] = relationship("Game", back_populates="category")
