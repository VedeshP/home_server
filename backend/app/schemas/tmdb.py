from pydantic import BaseModel


class TMDBSearchResult(BaseModel):
    tmdb_id: int
    title: str
    release_year: int | None = None
    overview: str | None = None
    poster_url: str | None = None
    rating: float | None = None
