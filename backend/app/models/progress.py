from datetime import datetime

from sqlalchemy import String, Float, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.utils.ids import gen_uuid


class PlaybackProgress(Base):
    __tablename__ = "playback_progress"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=gen_uuid)
    media_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("media.id", ondelete="CASCADE"), nullable=True, index=True
    )
    episode_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("episodes.id", ondelete="CASCADE"), nullable=True, index=True
    )
    progress_sec: Mapped[float] = mapped_column(Float, default=0.0)
    duration_sec: Mapped[float] = mapped_column(Float, default=0.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, index=True
    )
