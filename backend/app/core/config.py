from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # --- TMDB ---
    TMDB_API_KEY: str = ""
    TMDB_BASE_URL: str = "https://api.themoviedb.org/3"
    TMDB_IMAGE_BASE_URL: str = "https://image.tmdb.org/t/p/original"

    # --- DB / Broker ---
    DATABASE_URL: str = "sqlite+aiosqlite:////app/media/data/data.db"
    REDIS_URL: str = "redis://redis:6379/0"

    # --- Disk paths (inside the container) ---
    MEDIA_ROOT: str = "/app/media"
    DB_DIR: str = "/app/media/data"
    IMAGES_DIR: str = "/app/media/data/images"
    RAW_MOVIES_DIR: str = "/app/media/raw_movies"
    RAW_SERIES_DIR: str = "/app/media/raw_series"
    HLS_OUTPUT_DIR: str = "/app/media/data/transcoded_hls"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
