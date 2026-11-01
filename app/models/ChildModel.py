
from datetime import datetime, date
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    String,
    Date,
    Numeric,
    DateTime,
    ForeignKey,
    func,
)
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
        ForeignKey("user.id"),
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
