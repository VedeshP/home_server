from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.progress import ProgressUpdate, ProgressResponse
from app.services import library_service

router = APIRouter()


@router.post("/progress", response_model=ProgressResponse)
async def update_progress(payload: ProgressUpdate, db: AsyncSession = Depends(get_db)):
    return await library_service.upsert_progress(db, payload)
