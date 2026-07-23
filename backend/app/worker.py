"""Celery entrypoint - run with: celery -A app.worker.celery worker --loglevel=info
Task functions live in app/services/transcode_service.py; importing that module
here is what registers them against the shared celery_app instance."""
from app.core.celery_app import celery_app as celery
from app.services.transcode_service import process_video, process_episode  # noqa: F401

__all__ = ["celery"]
