"""Business logic for the admin TMDB-ingest workflow: search happens in the
endpoint (it's a 1-line passthrough), everything with side effects (image
downloads, DB writes, queuing a transcode) lives here so it's reusable and
unit-testable without spinning up FastAPI."""
import os

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.media import Media
from app.models.episode import Episode
from app.schemas.media import IngestMovieRequest, IngestSeriesRequest, ManualIngestMovieRequest, ManualIngestSeriesRequest
from app.schemas.episode import MapEpisodeRequest, BulkMapEpisodesRequest
from app.utils import tmdb_client
from app.services import image_service
from app.services.transcode_service import process_video, process_episode


async def ingest_movie(db: AsyncSession, payload: IngestMovieRequest) -> Media:
    if not os.path.exists(payload.file_path):
        raise HTTPException(400, f"file_path does not exist on disk: {payload.file_path}")

    details = await tmdb_client.get_tmdb_details(payload.tmdb_id, "movie")

    poster_local = await tmdb_client.download_image(
        details.get("poster_path"), f"{payload.tmdb_id}_poster.jpg", settings.IMAGES_DIR
    )
    backdrop_local = await tmdb_client.download_image(
        details.get("backdrop_path"), f"{payload.tmdb_id}_backdrop.jpg", settings.IMAGES_DIR
    )

    year = int(details["release_date"][:4]) if details.get("release_date") else 0

    media = Media(
        tmdb_id=payload.tmdb_id,
        type="MOVIE",
        title=details.get("title", ""),
        overview=details.get("overview", ""),
        rating=details.get("vote_average", 0.0),
        release_year=year,
        poster_path=poster_local,
        backdrop_path=backdrop_local,
        file_path=payload.file_path,
        hls_ready=False,
    )
    db.add(media)
    await db.commit()
    await db.refresh(media)

    if payload.direct:
        media.hls_ready = False  # Direct play means we don't have HLS!
    else:
        process_video.delay(media.id)  # kick off ffmpeg transcode in the background
        
    return media


async def manual_ingest_movie(db: AsyncSession, payload: ManualIngestMovieRequest) -> Media:
    if not os.path.exists(payload.file_path):
        raise HTTPException(400, f"file_path does not exist on disk: {payload.file_path}")

    # Generate an ID early to use for image filenames
    from app.utils.ids import gen_uuid
    media_id = gen_uuid()

    poster_local = await image_service.download_external_image(
        payload.poster_url, f"manual_movie_{media_id}_poster.jpg", settings.IMAGES_DIR
    )
    backdrop_local = await image_service.download_external_image(
        payload.backdrop_url, f"manual_movie_{media_id}_backdrop.jpg", settings.IMAGES_DIR
    )

    media = Media(
        id=media_id,
        tmdb_id=0,
        type="MOVIE",
        title=payload.title,
        overview=payload.overview,
        rating=0.0,
        release_year=payload.release_year,
        poster_path=poster_local,
        backdrop_path=backdrop_local,
        file_path=payload.file_path,
        hls_ready=False,
    )
    
    db.add(media)
    await db.commit()
    await db.refresh(media)

    if not payload.direct:
        process_video.delay(media.id)  # kick off ffmpeg transcode in the background
        
    return media

async def manual_ingest_series(db: AsyncSession, payload: ManualIngestSeriesRequest) -> Media:
    from app.utils.ids import gen_uuid
    media_id = gen_uuid()

    poster_local = await image_service.download_external_image(
        payload.poster_url, f"manual_series_{media_id}_poster.jpg", settings.IMAGES_DIR
    )
    backdrop_local = await image_service.download_external_image(
        payload.backdrop_url, f"manual_series_{media_id}_backdrop.jpg", settings.IMAGES_DIR
    )

    media = Media(
        id=media_id,
        tmdb_id=0,
        type="SERIES",
        title=payload.title,
        overview=payload.overview,
        rating=0.0,
        release_year=payload.release_year,
        poster_path=poster_local,
        backdrop_path=backdrop_local,
        file_path=None,
        hls_ready=False,
    )
    
    db.add(media)
    await db.commit()
    await db.refresh(media)
    return media


async def ingest_series(db: AsyncSession, payload: IngestSeriesRequest) -> Media:
    """Creates the SERIES 'cover' row. Episodes are mapped separately once
    you know where each episode's file lives on disk (see map_episode / bulk_map_episodes)."""
    details = await tmdb_client.get_tmdb_details(payload.tmdb_id, "series")

    poster_local = await tmdb_client.download_image(
        details.get("poster_path"), f"{payload.tmdb_id}_poster.jpg", settings.IMAGES_DIR
    )
    backdrop_local = await tmdb_client.download_image(
        details.get("backdrop_path"), f"{payload.tmdb_id}_backdrop.jpg", settings.IMAGES_DIR
    )

    year = int(details["first_air_date"][:4]) if details.get("first_air_date") else 0

    media = Media(
        tmdb_id=payload.tmdb_id,
        type="SERIES",
        title=details.get("name", ""),
        overview=details.get("overview", ""),
        rating=details.get("vote_average", 0.0),
        release_year=year,
        poster_path=poster_local,
        backdrop_path=backdrop_local,
        file_path=None,
        hls_ready=False,
    )
    db.add(media)
    await db.commit()
    await db.refresh(media)
    return media


async def _build_episode(
    media: Media, season_number: int, episode_number: int, file_path: str, season_cache: dict[int, dict] | None = None
) -> Episode:
    if not os.path.exists(file_path):
        raise HTTPException(400, f"file_path does not exist on disk: {file_path}")

    thumb_local = ""
    
    if media.tmdb_id == 0:
        # Manual ingest - we don't fetch from TMDB
        title = f"Episode {episode_number}"
        overview = ""
    else:
        if season_cache is not None:
            if season_number not in season_cache:
                season_cache[season_number] = await tmdb_client.get_tmdb_season(media.tmdb_id, season_number)
            season_data = season_cache[season_number]
        else:
            season_data = await tmdb_client.get_tmdb_season(media.tmdb_id, season_number)

        ep_meta = next(
            (e for e in season_data.get("episodes", []) if e.get("episode_number") == episode_number),
            {},
        )

        if ep_meta.get("still_path"):
            thumb_local = await tmdb_client.download_image(
                ep_meta["still_path"],
                f"{media.tmdb_id}_s{season_number}e{episode_number}.jpg",
                settings.IMAGES_DIR,
            )
            
        title = ep_meta.get("name", f"Episode {episode_number}")
        overview = ep_meta.get("overview", "")

    return Episode(
        media_id=media.id,
        season_number=season_number,
        episode_number=episode_number,
        title=title,
        overview=overview,
        thumbnail_path=thumb_local,
        file_path=file_path,
        hls_ready=False,
    )


async def map_episode(db: AsyncSession, media: Media, payload: MapEpisodeRequest) -> Episode:
    if media.type != "SERIES":
        raise HTTPException(400, "media is not a SERIES")

    episode = await _build_episode(media, payload.season_number, payload.episode_number, payload.file_path)
    db.add(episode)
    await db.commit()
    await db.refresh(episode)

    process_episode.delay(episode.id)
    return episode


async def bulk_map_episodes(db: AsyncSession, media: Media, payload: BulkMapEpisodesRequest) -> list[Episode]:
    """mapping keys look like 'S01E01' -> local file path."""
    if media.type != "SERIES":
        raise HTTPException(400, "media is not a SERIES")

    created: list[Episode] = []
    season_cache: dict[int, dict] = {}
    for key, file_path in payload.mapping.items():
        try:
            season_number = int(key[1:3])
            episode_number = int(key[4:6])
        except (ValueError, IndexError):
            raise HTTPException(400, f"bad key format: {key} (expected 'S01E01')")

        episode = await _build_episode(media, season_number, episode_number, file_path, season_cache)
        db.add(episode)
        created.append(episode)

    await db.commit()
    for episode in created:
        await db.refresh(episode)
        if not payload.direct:
            process_episode.delay(episode.id)

    return created
