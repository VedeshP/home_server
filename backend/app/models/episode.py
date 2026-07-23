from sqlalchemy import String, Integer, Boolean, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.utils.ids import gen_uuid


class Episode(Base):
    """Directly linked to Media (no separate Seasons table -> no extra JOIN)."""
    __tablename__ = "episodes"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=gen_uuid)
    media_id: Mapped[str] = mapped_column(String, ForeignKey("media.id", ondelete="CASCADE"), index=True)
    season_number: Mapped[int] = mapped_column(Integer, index=True)
    episode_number: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String, default="")
    overview: Mapped[str] = mapped_column(Text, default="")
    thumbnail_path: Mapped[str] = mapped_column(String, default="")
    file_path: Mapped[str | None] = mapped_column(String, nullable=True)
    hls_ready: Mapped[bool] = mapped_column(Boolean, default=False)
