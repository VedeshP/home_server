from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.schemas.media import MediaResponse
from app.schemas.common import HomeResponse
from app.services import library_service

router = APIRouter()


@router.get("/home", response_model=HomeResponse)
async def home(db: AsyncSession = Depends(get_db)):
    return await library_service.get_home(db)


@router.get("/search", response_model=list[MediaResponse])
async def search_local(query: str, db: AsyncSession = Depends(get_db)):
    return await library_service.search_local(db, query)


@router.get("/continue-watching", response_model=list[MediaResponse])
async def continue_watching(db: AsyncSession = Depends(get_db)):
    return await library_service.get_continue_watching(db)
