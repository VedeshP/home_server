from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.core.config import settings
from app.schemas.media import MediaResponse, IngestMovieRequest, IngestSeriesRequest, ManualIngestMovieRequest, ManualIngestSeriesRequest
from app.schemas.episode import EpisodeResponse, MapEpisodeRequest, BulkMapEpisodesRequest
from app.services import ingest_service, library_service
from app.utils import tmdb_client

router = APIRouter()


@router.get("/files")
async def list_available_files(type: str | None = None):
    roots = []
    if type == "movie":
        roots = [settings.RAW_MOVIES_DIR]
    elif type == "series":
        roots = [settings.RAW_SERIES_DIR]
    else:
        roots = [settings.RAW_MOVIES_DIR, settings.RAW_SERIES_DIR]

    available_files = []
    for root in roots:
        base = Path(root)
        if not base.exists():
            continue

        for path in sorted(base.rglob("*")):
            if path.is_file():
                relative_folder = "."
                try:
                    relative_folder = str(path.parent.relative_to(base))
                except ValueError:
                    pass

                available_files.append({
                    "name": path.name,
                    "path": str(path),
                    "folder": relative_folder,
                })

    return available_files


@router.post("/ingest/movie", response_model=MediaResponse)
async def ingest_movie(payload: IngestMovieRequest, db: AsyncSession = Depends(get_db)):
    return await ingest_service.ingest_movie(db, payload)


@router.post("/ingest/manual-movie", response_model=MediaResponse)
async def manual_ingest_movie(payload: ManualIngestMovieRequest, db: AsyncSession = Depends(get_db)):
    return await ingest_service.manual_ingest_movie(db, payload)


@router.post("/ingest/series", response_model=MediaResponse)
async def ingest_series(payload: IngestSeriesRequest, db: AsyncSession = Depends(get_db)):
    return await ingest_service.ingest_series(db, payload)


@router.post("/ingest/manual-series", response_model=MediaResponse)
async def manual_ingest_series(payload: ManualIngestSeriesRequest, db: AsyncSession = Depends(get_db)):
    return await ingest_service.manual_ingest_series(db, payload)


@router.get("/tmdb/{tmdb_id}/season/{season_number}")
async def get_season_episode_list(tmdb_id: int, season_number: int):
    """Helper for the admin UI: TMDB's episode list for a season, so you can
    match each one to a local file path before calling the map endpoints below."""
    return await tmdb_client.get_tmdb_season(tmdb_id, season_number)


@router.post("/series/{media_id}/episodes/map", response_model=EpisodeResponse)
async def map_single_episode(media_id: str, payload: MapEpisodeRequest, db: AsyncSession = Depends(get_db)):
    media = await library_service.get_media_or_404(db, media_id)
    return await ingest_service.map_episode(db, media, payload)


@router.post("/series/{media_id}/episodes/bulk-map", response_model=list[EpisodeResponse])
async def bulk_map_episodes(media_id: str, payload: BulkMapEpisodesRequest, db: AsyncSession = Depends(get_db)):
    media = await library_service.get_media_or_404(db, media_id)
    return await ingest_service.bulk_map_episodes(db, media, payload)
