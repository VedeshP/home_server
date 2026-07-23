from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.media import MediaResponse
from app.schemas.episode import EpisodeResponse
from app.services import library_service

router = APIRouter()


@router.get("/media/{media_id}", response_model=MediaResponse)
async def get_media(media_id: str, db: AsyncSession = Depends(get_db)):
    media = await library_service.get_media_or_404(db, media_id)
    # Attach raw file URL for direct play if available
    if hasattr(media, 'file_path') and media.file_path:
        # Strip any leading slash and prepend the Nginx /raw/ prefix that matches the location blocks
        cleaned_path = media.file_path.lstrip('/')
        media.raw_url = f"/raw/{cleaned_path}"  # e.g., /raw/raw_movies/movie.mkv
    return media


@router.get("/media/{media_id}/episodes", response_model=list[EpisodeResponse])
async def get_episodes(media_id: str, db: AsyncSession = Depends(get_db)):
    return await library_service.get_episodes_for_media(db, media_id)
