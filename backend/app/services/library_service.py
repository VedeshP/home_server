"""Query/mutation logic for the local library - the TV app's read paths
(home, search, episodes, progress) and the admin panel's list/delete.
Kept read-optimized per the flat schema: no JOIN needed to list episodes."""
from fastapi import HTTPException
from sqlalchemy import select, delete, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.media import Media
from app.models.episode import Episode
from app.models.progress import PlaybackProgress
from app.schemas.progress import ProgressUpdate
from app.schemas.common import HomeResponse


# ------------------------------------------------------------- admin side --
async def list_all_media(db: AsyncSession) -> list[Media]:
    result = await db.execute(select(Media).order_by(Media.added_at.desc()))
    return list(result.scalars().all())


async def delete_media(db: AsyncSession, media_id: str) -> None:
    media = await db.get(Media, media_id)
    if not media:
        raise HTTPException(404, "media not found")
    await db.execute(delete(Episode).where(Episode.media_id == media_id))
    await db.delete(media)
    await db.commit()


async def get_media_or_404(db: AsyncSession, media_id: str) -> Media:
    media = await db.get(Media, media_id)
    if not media:
        raise HTTPException(404, "media not found")
    return media


# ---------------------------------------------------------------- tv side --
async def get_home(db: AsyncSession) -> HomeResponse:
    recent_result = await db.execute(select(Media).order_by(desc(Media.added_at)).limit(10))
    recently_added = list(recent_result.scalars().all())

    movies_result = await db.execute(select(Media).where(Media.type == "MOVIE").order_by(desc(Media.added_at)).limit(20))
    movies = list(movies_result.scalars().all())

    series_result = await db.execute(select(Media).where(Media.type == "SERIES").order_by(desc(Media.added_at)).limit(20))
    series = list(series_result.scalars().all())

    progress_result = await db.execute(
        select(Media)
        .join(PlaybackProgress, PlaybackProgress.media_id == Media.id)
        .order_by(desc(PlaybackProgress.updated_at))
        .limit(10)
    )
    continue_watching = list(progress_result.scalars().all())

    return HomeResponse(
        recently_added=recently_added,
        continue_watching=continue_watching,
        movies=movies,
        series=series
    )


async def search_local(db: AsyncSession, query: str) -> list[Media]:
    result = await db.execute(select(Media).where(Media.title.ilike(f"%{query}%")).order_by(Media.title))
    return list(result.scalars().all())


async def get_episodes_for_media(db: AsyncSession, media_id: str) -> list[Episode]:
    media = await get_media_or_404(db, media_id)
    if media.type != "SERIES":
        raise HTTPException(400, "media is not a SERIES")

    result = await db.execute(
        select(Episode)
        .where(Episode.media_id == media_id)
        .order_by(Episode.season_number.asc(), Episode.episode_number.asc())
    )
    return list(result.scalars().all())


async def upsert_progress(db: AsyncSession, payload: ProgressUpdate) -> PlaybackProgress:
    if not payload.media_id and not payload.episode_id:
        raise HTTPException(400, "media_id or episode_id is required")

    existing: PlaybackProgress | None = None
    if payload.episode_id:
        result = await db.execute(select(PlaybackProgress).where(PlaybackProgress.episode_id == payload.episode_id))
        existing = result.scalar_one_or_none()
    elif payload.media_id:
        result = await db.execute(select(PlaybackProgress).where(PlaybackProgress.media_id == payload.media_id))
        existing = result.scalar_one_or_none()

    if existing:
        existing.progress_sec = payload.progress_sec
        existing.duration_sec = payload.duration_sec or existing.duration_sec
        await db.commit()
        await db.refresh(existing)
        return existing

    progress = PlaybackProgress(
        media_id=payload.media_id,
        episode_id=payload.episode_id,
        progress_sec=payload.progress_sec,
        duration_sec=payload.duration_sec,
    )
    db.add(progress)
    await db.commit()
    await db.refresh(progress)
    return progress


async def get_continue_watching(db: AsyncSession) -> list[Media]:
    result = await db.execute(
        select(Media)
        .join(PlaybackProgress, PlaybackProgress.media_id == Media.id)
        .order_by(desc(PlaybackProgress.updated_at))
        .limit(20)
    )
    return list(result.scalars().all())
