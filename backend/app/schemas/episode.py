from pydantic import BaseModel, ConfigDict


class EpisodeBase(BaseModel):
    media_id: str
    season_number: int
    episode_number: int
    title: str = ""
    overview: str = ""
    thumbnail_path: str = ""
    file_path: str | None = None
    hls_ready: bool = False


class EpisodeResponse(EpisodeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str


class MapEpisodeRequest(BaseModel):
    season_number: int
    episode_number: int
    file_path: str


class BulkMapEpisodesRequest(BaseModel):
    """file_path keyed by 'S{season}E{episode}', e.g. {'S01E01': 'D:/show/s01e01.mkv'}"""
    mapping: dict[str, str]
    direct: bool = False
