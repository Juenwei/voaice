
from datetime import datetime, date
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Integer,
    JSON,
    String,
    Date,
    Numeric,
    DateTime,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Child(Base):
    __tablename__ = "child"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
        autoincrement=True,
    )

    user_id: Mapped[str] = mapped_column(
        String,
        nullable=False,
    )

    name: Mapped[str] = mapped_column(
        String,
        nullable=False,
    )

    gender: Mapped[str | None] = mapped_column(
        String,
        nullable=True,
    )

    avatar: Mapped[str | None] = mapped_column(
        String,
        nullable=True,
    )

    dob: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    accumulated_stars: Mapped[Decimal] = mapped_column(
        Numeric,
        nullable=False,
        default=Decimal("0"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    insight: Mapped[str | None] = mapped_column(
        String,
        nullable=True,
    )

    streak_days: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
    )

    level: Mapped[str | None] = mapped_column(
        String,
        nullable=True,
        default="Beginner Articulation",
    )

    therapist_name: Mapped[str | None] = mapped_column(
        String,
        nullable=True,
    )

    target_sounds: Mapped[list[str] | None] = mapped_column(
        JSON,
        nullable=True,
        default=list,
    )

    recommendation: Mapped[dict | None] = mapped_column(
        JSONB,
        nullable=True,
    )
