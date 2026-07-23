from datetime import datetime
from pydantic import BaseModel, ConfigDict


class MediaBase(BaseModel):
    tmdb_id: int
    type: str  # MOVIE | SERIES
    title: str
    overview: str = ""
    rating: float = 0.0
    release_year: int = 0
    poster_path: str = ""
    backdrop_path: str = ""
    file_path: str | None = None
    hls_ready: bool = False


class MediaCreate(MediaBase):
    pass


class MediaResponse(MediaBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    raw_url: str | None = None
    hls_url: str | None = None
    added_at: datetime


class IngestMovieRequest(BaseModel):
    tmdb_id: int
    file_path: str
    direct: bool = False  # If true, skip transcoding and keep raw file


class IngestSeriesRequest(BaseModel):
    tmdb_id: int

class ManualIngestMovieRequest(BaseModel):
    title: str
    overview: str = ""
    release_year: int = 0
    file_path: str
    poster_url: str = ""
    backdrop_url: str = ""
    direct: bool = False

class ManualIngestSeriesRequest(BaseModel):
    title: str
    overview: str = ""
    release_year: int = 0
    poster_url: str = ""
    backdrop_url: str = ""
