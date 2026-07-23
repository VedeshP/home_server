from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.models.media import Media
from app.schemas.media import MediaResponse
from app.services import library_service
from app.services.transcode_service import process_video

router = APIRouter()


@router.get("/media", response_model=list[MediaResponse])
async def list_all_media(db: AsyncSession = Depends(get_db)):
    return await library_service.list_all_media(db)


@router.delete("/media/{media_id}")
async def delete_media(media_id: str, db: AsyncSession = Depends(get_db)):
    await library_service.delete_media(db, media_id)
    return {"ok": True}


@router.post("/media/{media_id}/retranscode")
async def retranscode_media(media_id: str, db: AsyncSession = Depends(get_db)):
    media = await db.get(Media, media_id)
    if not media:
        return {"ok": False, "error": "media not found"}

    media.hls_ready = False
    await db.commit()
    process_video.delay(media_id)
    return {"ok": True, "media_id": media_id}
