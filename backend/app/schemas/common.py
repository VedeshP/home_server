from pydantic import BaseModel

from app.schemas.media import MediaResponse


class HomeResponse(BaseModel):
    recently_added: list[MediaResponse]
    continue_watching: list[MediaResponse]
    movies: list[MediaResponse]
    series: list[MediaResponse]
