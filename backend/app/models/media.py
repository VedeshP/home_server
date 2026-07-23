from datetime import datetime

from sqlalchemy import String, Integer, Float, Boolean, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.utils.ids import gen_uuid


class Media(Base):
    """A Movie, or the top-level 'cover' record for a Series."""
    __tablename__ = "media"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=gen_uuid)
    tmdb_id: Mapped[int] = mapped_column(Integer, index=True)
    type: Mapped[str] = mapped_column(String, index=True)  # "MOVIE" | "SERIES"
    title: Mapped[str] = mapped_column(String, index=True)
    overview: Mapped[str] = mapped_column(Text, default="")
    rating: Mapped[float] = mapped_column(Float, default=0.0)
    release_year: Mapped[int] = mapped_column(Integer, default=0)
    poster_path: Mapped[str] = mapped_column(String, default="")
    backdrop_path: Mapped[str] = mapped_column(String, default="")
    added_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)

    # Movie-only fields (NULL for SERIES)
    file_path: Mapped[str | None] = mapped_column(String, nullable=True)
    hls_ready: Mapped[bool] = mapped_column(Boolean, default=False)
