"""Single shared Celery instance. Task modules (see app/services/transcode_service.py)
import this and register their @celery_app.task functions against it."""
from celery import Celery

from app.core.config import settings

celery_app = Celery(
    "home_server",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)
