from datetime import datetime

from sqlalchemy import DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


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

    create_at: Mapped[datetime] = mapped_column(
        "createAt",
        DateTime(timezone=True),
        server_default=func.now(),
        deferred=True,
    )

    updated_at: Mapped[datetime] = mapped_column(
        "updatedAt",
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        deferred=True,
    )
