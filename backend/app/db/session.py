import os

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker

from app.core.config import settings
from app.db.base import Base

# Import model modules so their tables are registered on Base.metadata
# before init_db() runs create_all(). (models/__init__.py does this too,
# but importing it explicitly here keeps the dependency obvious.)
from app import models  # noqa: F401

# Make sure the folder that will hold data.db actually exists before we connect.
os.makedirs(settings.DB_DIR, exist_ok=True)

engine = create_async_engine(settings.DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, expire_on_commit=False)


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
