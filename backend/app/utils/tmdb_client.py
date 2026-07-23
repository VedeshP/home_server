"""Thin async wrapper around the raw TMDB v3 API - no DB or business logic here.
Higher-level ingest logic (downloading images to the right folder, writing
DB rows, etc.) lives in app/services/ingest_service.py."""
import os
import httpx

from app.core.config import settings

TIMEOUT = 15.0


def _params(**extra) -> dict:
    return {"api_key": settings.TMDB_API_KEY, **extra}


async def search_tmdb(query: str, type_: str) -> list[dict]:
    """type_ is 'movie' or 'series' (TMDB calls series 'tv')."""
    tmdb_type = "tv" if type_.lower() in ("series", "tv") else "movie"
    url = f"{settings.TMDB_BASE_URL}/search/{tmdb_type}"

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(url, params=_params(query=query))
        resp.raise_for_status()
        data = resp.json()

    results = []
    for r in data.get("results", [])[:10]:
        title = r.get("title") or r.get("name")
        date = r.get("release_date") or r.get("first_air_date") or ""
        year = int(date[:4]) if date[:4].isdigit() else None
        poster = r.get("poster_path")
        results.append({
            "tmdb_id": r.get("id"),
            "title": title,
            "release_year": year,
            "overview": r.get("overview"),
            "poster_url": f"{settings.TMDB_IMAGE_BASE_URL}{poster}" if poster else None,
            "rating": r.get("vote_average"),
        })
    return results


async def get_tmdb_details(tmdb_id: int, type_: str) -> dict:
    tmdb_type = "tv" if type_.lower() in ("series", "tv") else "movie"
    url = f"{settings.TMDB_BASE_URL}/{tmdb_type}/{tmdb_id}"

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(url, params=_params())
        resp.raise_for_status()
        return resp.json()


async def get_tmdb_season(tmdb_id: int, season_number: int) -> dict:
    """Only relevant for series - returns the episode list for one season."""
    url = f"{settings.TMDB_BASE_URL}/tv/{tmdb_id}/season/{season_number}"

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(url, params=_params())
        resp.raise_for_status()
        return resp.json()


async def download_image(image_path: str, filename: str, output_dir: str) -> str:
    """Downloads a TMDB image (e.g. '/abc123.jpg') to output_dir/filename.
    Returns the local path written, or '' if there was nothing to download."""
    if not image_path:
        return ""

    os.makedirs(output_dir, exist_ok=True)
    url = f"{settings.TMDB_IMAGE_BASE_URL}{image_path}"
    local_path = os.path.join(output_dir, filename)

    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        with open(local_path, "wb") as f:
            f.write(resp.content)

    return local_path
