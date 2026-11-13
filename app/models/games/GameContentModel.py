from app.database import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship 
from sqlalchemy import (Index, Integer, ForeignKey, SmallInteger, DateTime, String, Numeric, Boolean)
from sqlalchemy import func
from sqlalchemy import CheckConstraint
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from datetime import datetime
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from app.models.games.PhonemeModel import Phoneme
    from app.models.games.GameModel import GameProgress


class GameContent(Base):
    __tablename__ = "game_contents"
    __table_args__ = (
        Index("idx_game_contents_progress_id", "game_progress_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    game_progress_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("game_progresses.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    sentence: Mapped[str] = mapped_column(String(200), nullable=False)
    img_url: Mapped[str] = mapped_column(String(200), nullable=False)
    video_url: Mapped[str | None] = mapped_column(String(200), nullable=True)
    sentence_audio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    tried_attempts: Mapped[int | None] = mapped_column(
        SmallInteger, default=0, server_default="0"
    )
    sentence_pcc_score: Mapped[float | None] = mapped_column(Numeric(5,2 ,asdecimal=False), nullable=True)
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    )

    # Relationships
    progress: Mapped["GameProgress"] = relationship("GameProgress", back_populates="contents")
    words: Mapped[list["ContentsWord"]] = relationship(
        "ContentsWord",
        back_populates="game_content",
        cascade="all, delete-orphan",
    )

class ContentsWord(Base):
    __tablename__ = "contents_word"
    __table_args__ = (
        CheckConstraint(
            "soda_errors IS NULL OR (jsonb_typeof(soda_errors) = 'array' AND jsonb_array_length(soda_errors) <= 3)",
            name="ck_contents_word_soda_errors_max_3",
        ),
        Index("idx_contents_word_content_id", "game_content_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    game_content_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("game_contents.id", ondelete="CASCADE"), nullable=False
    )
    word: Mapped[str] = mapped_column(String(30), nullable=False)
    syllabus: Mapped[list[str] | None] = mapped_column(String(100), nullable=True)
    audio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    syllable_audio_url: Mapped[list[str] | None] = mapped_column(ARRAY(String(500)), nullable=True)
    soda_errors: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONB, nullable=True, default=None)
    pcc_score: Mapped[float | None] = mapped_column(Numeric(5, 2, asdecimal=False), nullable=True, default=None)
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime, server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    )

    # Relationships
    game_content: Mapped["GameContent"] = relationship("GameContent", back_populates="words")
    phoneme_links: Mapped[list["ContentWordPhoneme"]] = relationship(
        "ContentWordPhoneme",
        back_populates="contents_word",
        cascade="all, delete-orphan",
        order_by="ContentWordPhoneme.phoneme_seq_order",
    )

class ContentWordPhoneme(Base):
    __tablename__ = "contentword_phoneme"
    __table_args__ = (
        CheckConstraint("phoneme_seq_order > 0", name="ck_contentword_phoneme_seq_order_positive"),
        Index("idx_contentword_phoneme_phoneme_id", "phoneme_id"),
    )

    contents_word_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("contents_word.id", ondelete="CASCADE"), primary_key=True
    )
    phoneme_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("phonemes.id", ondelete="RESTRICT"), nullable=False
    )
    phoneme_seq_order: Mapped[int] = mapped_column(SmallInteger, primary_key=True)

    # Relationships
    contents_word: Mapped["ContentsWord"] = relationship(
        "ContentsWord", back_populates="phoneme_links"
    )
    phoneme: Mapped["Phoneme"] = relationship("Phoneme", back_populates="word_links")


