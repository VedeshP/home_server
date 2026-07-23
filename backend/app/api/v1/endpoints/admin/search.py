from fastapi import APIRouter, HTTPException

from app.schemas.tmdb import TMDBSearchResult
from app.utils import tmdb_client

router = APIRouter()


@router.get("/search", response_model=list[TMDBSearchResult])
async def search(query: str, type: str = "movie"):
    if not query.strip():
        raise HTTPException(400, "query is required")
    return await tmdb_client.search_tmdb(query, type)
