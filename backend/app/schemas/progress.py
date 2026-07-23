from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ProgressUpdate(BaseModel):
    media_id: str | None = None
    episode_id: str | None = None
    progress_sec: float
    duration_sec: float = 0.0


class ProgressResponse(ProgressUpdate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    updated_at: datetime
