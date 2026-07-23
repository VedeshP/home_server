"""Combines every endpoint module into one router mounted at /api in main.py.
Add new endpoint modules here as the project grows - each stays a small,
single-purpose file under endpoints/admin/ or endpoints/tv/."""
from fastapi import APIRouter

from app.api.v1.endpoints.admin import search as admin_search
from app.api.v1.endpoints.admin import ingest as admin_ingest
from app.api.v1.endpoints.admin import media as admin_media
from app.api.v1.endpoints.tv import home as tv_home
from app.api.v1.endpoints.tv import media as tv_media
from app.api.v1.endpoints.tv import progress as tv_progress

api_router = APIRouter()

api_router.include_router(admin_search.router, prefix="/admin", tags=["admin"])
api_router.include_router(admin_ingest.router, prefix="/admin", tags=["admin"])
api_router.include_router(admin_media.router, prefix="/admin", tags=["admin"])

api_router.include_router(tv_home.router, prefix="/tv", tags=["tv"])
api_router.include_router(tv_media.router, prefix="/tv", tags=["tv"])
api_router.include_router(tv_progress.router, prefix="/tv", tags=["tv"])
